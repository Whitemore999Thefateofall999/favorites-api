
import {
    Injectable,
    NotFoundException,
    ConflictException,
    ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, QueryFailedError } from 'typeorm';
import { Favorite } from './entities/favorite.entity';
import { Property } from './entities/property.entity';
import { CreateFavoriteDto } from './dto/create-favorite.dto';
import { QueryFavoritesDto } from './dto/query-favorites.dto';

@Injectable()
export class FavoritesService {
    constructor(
        @InjectRepository(Favorite)
        private favoriteRepository: Repository<Favorite>,

        @InjectRepository(Property)
        private propertyRepository: Repository<Property>,
    ) {}

    async create(userId: string, dto: CreateFavoriteDto) {
        try {
            const property = await this.propertyRepository.findOne({
                where: { id: dto.propertyId },
            });

            if (!property) {
                throw new NotFoundException('Property not found');
            }

            const favorite = await this.favoriteRepository.save({
                userId,
                propertyId: dto.propertyId,
                tag: dto.tag,
            });

            return this.favoriteRepository.findOne({
                where: { id: favorite.id },
                relations: { property: true },
            });
        } catch (error) {
            if (error instanceof QueryFailedError) {
                const driverError = error.driverError as Error & {
                    code?: string;
                    constraint?: string;
                };

                if (
                    driverError.code === '23505' &&
                    driverError.constraint === 'UQ_f9c880e929c6fa3bdb17c3f6d12'
                ) {
                    throw new ConflictException('Property already favorited');
                }
            }

            throw error;
        }
    }

    async findAll(userId: string, query: QueryFavoritesDto) {
        const { tag, savedAfter, page = 1, limit = 10 } = query;

        const queryBuilder = this.favoriteRepository
            .createQueryBuilder('favorite')
            .leftJoinAndSelect('favorite.property', 'property')
            .where('favorite.userId = :userId', { userId })
            .orderBy('favorite.savedAt', 'DESC')
            .skip((page - 1) * limit)
            .take(limit);

        if (tag) {
            queryBuilder.andWhere('favorite.tag = :tag', { tag });
        }

        if (savedAfter) {
            queryBuilder.andWhere('favorite.savedAt >= :savedAfter', {
                savedAfter: new Date(savedAfter),
            });
        }

        const [data, total] = await queryBuilder.getManyAndCount();

        return {
            data,
            meta: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            },
        };
    }

    async findOne(userId: string, favoriteId: string) {
        const favorite = await this.favoriteRepository.findOne({
            where: { id: favoriteId },
            relations: { property: true },
        });

        if (!favorite) {
            throw new NotFoundException('Favorite not found');
        }

        if (favorite.userId !== userId) {
            throw new ForbiddenException(
                'You do not have access to this favorite',
            );
        }

        return favorite;
    }

    async remove(userId: string, favoriteId: string) {
        const favorite = await this.favoriteRepository.findOne({
            where: { id: favoriteId },
        });

        if (!favorite) {
            throw new NotFoundException('Favorite not found');
        }

        if (favorite.userId !== userId) {
            throw new ForbiddenException(
                'You do not have permission to delete this favorite',
            );
        }

        const result = await this.favoriteRepository.delete({
            id: favoriteId,
            userId,
        });

        if (!result.affected) {
            throw new NotFoundException('Favorite not found');
        }

        return favorite;
    }

    async removeByProperty(userId: string, propertyId: string) {
        const favorite = await this.favoriteRepository.findOne({
            where: { userId, propertyId },
        });

        if (!favorite) {
            throw new NotFoundException('Favorite not found');
        }

        const result = await this.favoriteRepository.delete({
            id: favorite.id,
            userId,
            propertyId,
        });

        if (!result.affected) {
            throw new NotFoundException('Favorite not found');
        }

        return favorite;
    }

    async checkFavorite(userId: string, propertyId: string) {
        const favorite = await this.favoriteRepository.findOne({
            where: { userId, propertyId },
        });

        return { isFavorited: !!favorite };
    }
}
