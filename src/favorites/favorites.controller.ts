import { Controller, Get, Post, Delete, Body, Param, Query, Req, UseGuards, HttpCode, HttpStatus, ParseUUIDPipe } from '@nestjs/common'; // changed: added ParseUUIDPipe
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { FavoritesService } from './favorites.service';
import { CreateFavoriteDto } from './dto/create-favorite.dto';
import { QueryFavoritesDto } from './dto/query-favorites.dto';
import { Favorite as FavoriteEntity } from './entities/favorite.entity';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';

interface AuthenticatedRequest {
  user: {
    id: string;
    email: string;
  };
}

@ApiTags('favorites')
@ApiBearerAuth()
@ApiResponse({
  status: 400,
  description: 'Invalid request data or parameters',
})
@ApiResponse({
  status: 401,
  description: 'Invalid or missing authentication token',
})
@UseGuards(JwtAuthGuard)
@Controller('favorites')
export class FavoritesController {
  constructor(private readonly favoritesService: FavoritesService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new favorite' })
  @ApiResponse({ status: 201, description: 'Favorite created', type: FavoriteEntity })
  @ApiResponse({ status: 409, description: 'Property already favorited' })
  @ApiResponse({ status: 404, description: 'Property not found' })
  create(@Req() req: AuthenticatedRequest, @Body() dto: CreateFavoriteDto) {
    return this.favoritesService.create(req.user.id, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all favorites with pagination and filters' })
  @ApiResponse({ status: 200, description: 'List of favorites' })
  findAll(@Req() req: AuthenticatedRequest, @Query() query: QueryFavoritesDto) {
    return this.favoritesService.findAll(req.user.id, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single favorite by ID' })
  @ApiResponse({ status: 200, description: 'Favorite found', type: FavoriteEntity })
  @ApiResponse({ status: 404, description: 'Favorite not found' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  findOne(@Req() req: AuthenticatedRequest, @Param('id', ParseUUIDPipe) id: string) { // changed
    return this.favoritesService.findOne(req.user.id, id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a favorite by ID' })
  @ApiResponse({ status: 200, description: 'Favorite deleted' })
  @ApiResponse({ status: 404, description: 'Favorite not found' })
  @ApiResponse({ status: 403, description: 'Permission denied' })
  remove(@Req() req: AuthenticatedRequest, @Param('id', ParseUUIDPipe) id: string) { // changed
    return this.favoritesService.remove(req.user.id, id);
  }

  @Delete('property/:propertyId')
  @ApiOperation({ summary: 'Delete a favorite by property ID' })
  @ApiResponse({ status: 200, description: 'Favorite deleted' })
  @ApiResponse({ status: 404, description: 'Favorite not found' })
  removeByProperty(@Req() req: AuthenticatedRequest, @Param('propertyId', ParseUUIDPipe) propertyId: string) { // changed
    return this.favoritesService.removeByProperty(req.user.id, propertyId);
  }

  @Get('check/:propertyId')
  @ApiOperation({ summary: 'Check if a property is favorited' })
  @ApiResponse({ status: 200, description: 'Favorite status' })
  checkFavorite(@Req() req: AuthenticatedRequest, @Param('propertyId', ParseUUIDPipe) propertyId: string) { // changed
    return this.favoritesService.checkFavorite(req.user.id, propertyId);
  }
}