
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
    delete: jest.fn(),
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

  const userId = 'db904c1a-2462-46c9-b4ec-0cfc3a0f8160';
  const favoriteId = '31e04d8d-5d36-4cef-bbee-4ea7aac9af28';
  const propertyId = 'a7124ed9-f3bb-475c-a9ad-412d40b8270b';
  const otherUserId = '99678901-ef13-4ad8-a19e-6f3f1350273c';

  const dto = {
    propertyId,
    tag: 'Dream Home',
  };

  it('should successfully create a favorite', async () => {
    const property = {
      id: propertyId,
      title: 'Test Apartment',
      location: 'Lekki, Lagos',
      price: 5000000,
    };

    const savedFavorite = {
      id: favoriteId,
      userId,
      propertyId,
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
    propertyRepository.findOne.mockResolvedValue(null);

    await expect(
      service.create(userId, dto),
    ).rejects.toThrow(NotFoundException);

    expect(propertyRepository.findOne).toHaveBeenCalled();
    expect(favoriteRepository.save).not.toHaveBeenCalled();
  });

  it('should throw ConflictException when the property is already favorited', async () => {
    propertyRepository.findOne.mockResolvedValue({
      id: propertyId,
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

    await expect(
      service.create(userId, dto),
    ).rejects.toThrow(ConflictException);

    expect(favoriteRepository.findOne).not.toHaveBeenCalled();
  });

  it('should propagate an unrelated unique constraint violation', async () => {
    propertyRepository.findOne.mockResolvedValue({
      id: propertyId,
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

    await expect(
      service.create(userId, dto),
    ).rejects.toBe(queryError);

    expect(favoriteRepository.findOne).not.toHaveBeenCalled();
  });

  it('should propagate other database errors without converting them to ConflictException', async () => {
    propertyRepository.findOne.mockResolvedValue({
      id: propertyId,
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

    await expect(
      service.create(userId, dto),
    ).rejects.toBe(queryError);

    expect(favoriteRepository.findOne).not.toHaveBeenCalled();
  });

  it('should throw ForbiddenException when the favorite belongs to another user', async () => {
    favoriteRepository.findOne.mockResolvedValueOnce({
      id: favoriteId,
      userId: otherUserId,
    });

    await expect(
      service.findOne(userId, favoriteId),
    ).rejects.toThrow(ForbiddenException);
  });

  it('should throw NotFoundException when the favorite does not exist', async () => {
    favoriteRepository.findOne.mockResolvedValueOnce(null);

    await expect(
      service.findOne(userId, favoriteId),
    ).rejects.toThrow(NotFoundException);
  });

  it('should return the favorite when it belongs to the requesting user', async () => {
    const favorite = {
      id: favoriteId,
      userId,
    };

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
    const favorites = [
      {
        id: favoriteId,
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
    const favorites = [
      {
        id: favoriteId,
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

  // DELETE BY FAVORITE ID TESTS

  it('should remove the favorite when it belongs to the requesting user', async () => {
    const favorite = {
      id: favoriteId,
      userId,
      propertyId,
    };

    favoriteRepository.findOne.mockResolvedValueOnce(favorite);

    favoriteRepository.delete.mockResolvedValueOnce({
      affected: 1,
    });

    await expect(
      service.remove(userId, favoriteId),
    ).resolves.toEqual(favorite);

    expect(favoriteRepository.findOne).toHaveBeenCalledWith({
      where: { id: favoriteId },
    });

    expect(favoriteRepository.delete).toHaveBeenCalledWith({
      id: favoriteId,
      userId,
    });
  });

  it('should reject deletion when the favorite belongs to another user', async () => {
    favoriteRepository.findOne.mockResolvedValueOnce({
      id: favoriteId,
      userId: otherUserId,
      propertyId,
    });

    await expect(
      service.remove(userId, favoriteId),
    ).rejects.toThrow(ForbiddenException);

    expect(favoriteRepository.delete).not.toHaveBeenCalled();
  });

  it('should reject deletion when the favorite does not exist', async () => {
    favoriteRepository.findOne.mockResolvedValueOnce(null);

    await expect(
      service.remove(userId, favoriteId),
    ).rejects.toThrow(NotFoundException);

    expect(favoriteRepository.delete).not.toHaveBeenCalled();
  });

  it('should throw NotFoundException when another request already deleted the favorite', async () => {
    favoriteRepository.findOne.mockResolvedValueOnce({
      id: favoriteId,
      userId,
      propertyId,
    });

    favoriteRepository.delete.mockResolvedValueOnce({
      affected: 0,
    });

    await expect(
      service.remove(userId, favoriteId),
    ).rejects.toThrow(NotFoundException);

    expect(favoriteRepository.delete).toHaveBeenCalledWith({
      id: favoriteId,
      userId,
    });
  });

  // DELETE BY PROPERTY ID TESTS

  it('should delete a favorite by property ID for the requesting user', async () => {
    const favorite = {
      id: favoriteId,
      userId,
      propertyId,
    };

    favoriteRepository.findOne.mockResolvedValueOnce(favorite);

    favoriteRepository.delete.mockResolvedValueOnce({
      affected: 1,
    });

    await expect(
      service.removeByProperty(userId, propertyId),
    ).resolves.toEqual(favorite);

    expect(favoriteRepository.findOne).toHaveBeenCalledWith({
      where: {
        userId,
        propertyId,
      },
    });

    expect(favoriteRepository.delete).toHaveBeenCalledWith({
      id: favoriteId,
      userId,
      propertyId,
    });
  });

  it('should reject property deletion when the user has no matching favorite', async () => {
    favoriteRepository.findOne.mockResolvedValueOnce(null);

    await expect(
      service.removeByProperty(userId, propertyId),
    ).rejects.toThrow(NotFoundException);

    expect(favoriteRepository.findOne).toHaveBeenCalledWith({
      where: {
        userId,
        propertyId,
      },
    });

    expect(favoriteRepository.delete).not.toHaveBeenCalled();
  });

  it('should reject property deletion when another request already deleted the favorite', async () => {
    favoriteRepository.findOne.mockResolvedValueOnce({
      id: favoriteId,
      userId,
      propertyId,
    });

    favoriteRepository.delete.mockResolvedValueOnce({
      affected: 0,
    });

    await expect(
      service.removeByProperty(userId, propertyId),
    ).rejects.toThrow(NotFoundException);

    expect(favoriteRepository.delete).toHaveBeenCalledWith({
      id: favoriteId,
      userId,
      propertyId,
    });
  });
});
