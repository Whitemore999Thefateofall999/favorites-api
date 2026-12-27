
import { FavoritesService } from './favorites.service';
import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { QueryFailedError } from 'typeorm';

describe('FavoritesService', () => {
  let service: FavoritesService;

  const favoriteRepository = {
    save: jest.fn(),
    findOne: jest.fn(),
    createQueryBuilder: jest.fn(),
    remove: jest.fn(),
  };

  const propertyRepository = {
    findOne: jest.fn(),
  };

  beforeEach(() => {
    jest.resetAllMocks();

    service = new FavoritesService(
      favoriteRepository as any,
      propertyRepository as any,
    );
  });

  it('should successfully create a favorite', async () => {
    const userId = 'db904c1a-2462-46c9-b4ec-0cfc3a0f8160';

    const dto = {
      propertyId: 'a7124ed9-f3bb-475c-a9ad-412d40b8270b',
      tag: 'Dream Home',
    };

    const property = {
      id: dto.propertyId,
      title: 'Test Apartment',
      location: 'Lekki, Lagos',
      price: 5000000,
    };

    const savedFavorite = {
      id: '31e04d8d-5d36-4cef-bbee-4ea7aac9af28',
      userId,
      propertyId: dto.propertyId,
      tag: dto.tag,
    };

    propertyRepository.findOne.mockResolvedValue(property);
    favoriteRepository.save.mockResolvedValue(savedFavorite);
    favoriteRepository.findOne.mockResolvedValue({
      ...savedFavorite,
      property,
    });

    const result = await service.create(userId, dto);

    expect(result).toEqual({
      ...savedFavorite,
      property,
    });

    expect(propertyRepository.findOne).toHaveBeenCalled();
    expect(favoriteRepository.save).toHaveBeenCalled();
  });

  it('should throw NotFoundException when property does not exist', async () => {
    const userId = 'db904c1a-2462-46c9-b4ec-0cfc3a0f8160';

    const dto = {
      propertyId: 'a7124ed9-f3bb-475c-a9ad-412d40b8270b',
      tag: 'Dream Home',
    };

    propertyRepository.findOne.mockResolvedValue(null);

    await expect(service.create(userId, dto)).rejects.toThrow(
      NotFoundException,
    );

    expect(propertyRepository.findOne).toHaveBeenCalled();
    expect(favoriteRepository.save).not.toHaveBeenCalled();
  });

  it('should throw ConflictException when the property is already favorited', async () => {
    const userId = 'db904c1a-2462-46c9-b4ec-0cfc3a0f8160';

    const dto = {
      propertyId: 'a7124ed9-f3bb-475c-a9ad-412d40b8270b',
      tag: 'Dream Home',
    };

    propertyRepository.findOne.mockResolvedValue({
      id: dto.propertyId,
    });

    const driverError = Object.assign(
      new Error('Duplicate favorite'),
      {
        code: '23505',
        constraint: 'UQ_f9c880e929c6fa3bdb17c3f6d12',
      },
    );

    favoriteRepository.save.mockRejectedValue(
      new QueryFailedError(
        'INSERT INTO favorites',
        [],
        driverError,
      ),
    );

    await expect(service.create(userId, dto)).rejects.toThrow(
      ConflictException,
    );

    expect(favoriteRepository.findOne).not.toHaveBeenCalled();
  });

  it('should propagate an unrelated unique constraint violation', async () => {
    const userId = 'db904c1a-2462-46c9-b4ec-0cfc3a0f8160';

    const dto = {
      propertyId: 'a7124ed9-f3bb-475c-a9ad-412d40b8270b',
      tag: 'Dream Home',
    };

    propertyRepository.findOne.mockResolvedValue({
      id: dto.propertyId,
    });

    const driverError = Object.assign(
      new Error('Unrelated unique constraint violation'),
      {
        code: '23505',
        constraint: 'PK_890818d27523748dd36a4d1bdc8',
      },
    );

    const queryError = new QueryFailedError(
      'INSERT INTO favorites',
      [],
      driverError,
    );

    favoriteRepository.save.mockRejectedValue(queryError);

    await expect(service.create(userId, dto)).rejects.toBe(
      queryError,
    );

    expect(favoriteRepository.findOne).not.toHaveBeenCalled();
  });

  it('should propagate other database errors without converting them to ConflictException', async () => {
    const userId = 'db904c1a-2462-46c9-b4ec-0cfc3a0f8160';

    const dto = {
      propertyId: 'a7124ed9-f3bb-475c-a9ad-412d40b8270b',
      tag: 'Dream Home',
    };

    propertyRepository.findOne.mockResolvedValue({
      id: dto.propertyId,
    });

    const driverError = Object.assign(
      new Error('Foreign key constraint violation'),
      {
        code: '23503',
        constraint: 'FK_39fd1b53d2b44d5bc1d766f9a2a',
      },
    );

    const queryError = new QueryFailedError(
      'INSERT INTO favorites',
      [],
      driverError,
    );

    favoriteRepository.save.mockRejectedValue(queryError);

    await expect(service.create(userId, dto)).rejects.toBe(
      queryError,
    );

    expect(favoriteRepository.findOne).not.toHaveBeenCalled();
  });

  it('should throw ForbiddenException when the favorite belongs to another user', async () => {
    const userId = 'db904c1a-2462-46c9-b4ec-0cfc3a0f8160';
    const favoriteId = '31e04d8d-5d36-4cef-bbee-4ea7aac9af28';
    const ownerId = 'a7124ed9-f3bb-475c-a9ad-412d40b8270b';

    favoriteRepository.findOne.mockResolvedValueOnce({
      id: favoriteId,
      userId: ownerId,
    });

    await expect(
      service.findOne(userId, favoriteId),
    ).rejects.toThrow(ForbiddenException);
  });

  it('should throw NotFoundException when the favorite does not exist', async () => {
    const userId = 'db904c1a-2462-46c9-b4ec-0cfc3a0f8160';
    const favoriteId = '31e04d8d-5d36-4cef-bbee-4ea7aac9af28';

    favoriteRepository.findOne.mockResolvedValueOnce(null);

    await expect(
      service.findOne(userId, favoriteId),
    ).rejects.toThrow(NotFoundException);
  });

  it('should return the favorite when it belongs to the requesting user', async () => {
    const userId = 'db904c1a-2462-46c9-b4ec-0cfc3a0f8160';
    const favoriteId = '31e04d8d-5d36-4cef-bbee-4ea7aac9af28';

    const favorite = { id: favoriteId, userId };

    favoriteRepository.findOne.mockResolvedValueOnce(favorite);

    await expect(
      service.findOne(userId, favoriteId),
    ).resolves.toEqual(favorite);

    expect(favoriteRepository.findOne).toHaveBeenCalledWith({
      where: { id: favoriteId },
      relations: { property: true },
    });
  });

  it('should list the user’s favorites with default pagination', async () => {
    const userId = 'db904c1a-2462-46c9-b4ec-0cfc3a0f8160';

    const favorites = [
      {
        id: '31e04d8d-5d36-4cef-bbee-4ea7aac9af28',
        userId,
      },
    ];

    const queryBuilder = {
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getManyAndCount: jest.fn().mockResolvedValue([favorites, 1]),
    };

    favoriteRepository.createQueryBuilder.mockReturnValueOnce(
      queryBuilder,
    );

    await expect(
      service.findAll(userId, { page: 1, limit: 10 }),
    ).resolves.toEqual({
      data: favorites,
      meta: {
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      },
    });

    expect(queryBuilder.where).toHaveBeenCalledWith(
      'favorite.userId = :userId',
      { userId },
    );

    expect(queryBuilder.skip).toHaveBeenCalledWith(0);
    expect(queryBuilder.take).toHaveBeenCalledWith(10);
  });

  it('should skip the first 10 favorites when requesting page 2', async () => {
    const userId = 'db904c1a-2462-46c9-b4ec-0cfc3a0f8160';

    const favorites = [
      {
        id: '31e04d8d-5d36-4cef-bbee-4ea7aac9af28',
        userId,
      },
    ];

    const queryBuilder = {
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getManyAndCount: jest.fn().mockResolvedValue([favorites, 21]),
    };

    favoriteRepository.createQueryBuilder.mockReturnValueOnce(
      queryBuilder,
    );

    await expect(
      service.findAll(userId, { page: 2, limit: 10 }),
    ).resolves.toEqual({
      data: favorites,
      meta: {
        total: 21,
        page: 2,
        limit: 10,
        totalPages: 3,
      },
    });

    expect(queryBuilder.skip).toHaveBeenCalledWith(10);
    expect(queryBuilder.take).toHaveBeenCalledWith(10);
  });

  it('should remove the favorite when it belongs to the requesting user', async () => {
    const userId = 'db904c1a-2462-46c9-b4ec-0cfc3a0f8160';
    const favoriteId = '31e04d8d-5d36-4cef-bbee-4ea7aac9af28';

    const favorite = { id: favoriteId, userId };

    favoriteRepository.findOne.mockResolvedValueOnce(favorite);
    favoriteRepository.remove.mockResolvedValueOnce(favorite);

    await expect(
      service.remove(userId, favoriteId),
    ).resolves.toEqual(favorite);

    expect(favoriteRepository.findOne).toHaveBeenCalledWith({
      where: { id: favoriteId },
    });

    expect(favoriteRepository.remove).toHaveBeenCalledWith(favorite);
  });
});
