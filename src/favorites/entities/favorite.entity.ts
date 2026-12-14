import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, Unique, } from 'typeorm';
import type { Relation } from 'typeorm';
import { User } from '../../auth/entities/user.entity';
import { Property } from './property.entity';

@Entity('favorites')
@Unique(['userId', 'propertyId'])
export class Favorite {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @Column()
  propertyId: string;

  @Column({ nullable: true })
  tag: string;

  @CreateDateColumn()
  savedAt: Date;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
    user: Relation<User>;

  @ManyToOne(() => Property, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'propertyId' })
    property: Relation<Property>;
}

export { Favorite as FavoriteEntity };