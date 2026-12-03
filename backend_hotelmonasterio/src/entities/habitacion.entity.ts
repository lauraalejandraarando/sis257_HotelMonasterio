import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

import { TipoHabitacion } from './tipo-habitacion.entity';

// MODIFICADO POR BRAYAN: Permitir reutilizar números de habitaciones inactivas.
@Index('UQ_habitaciones_numero_activas', ['numero'], {
  unique: true,
  where: `"estado" <> 'inactiva'`,
})
@Entity('habitaciones')
export class Habitacion {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 20 })
  numero: string;

  @Column({ type: 'int' })
  piso: number;

  @Column({ length: 30, default: 'disponible' })
  estado: string;

  @Column({ type: 'text', nullable: true })
  observaciones: string;

  @ManyToOne(() => TipoHabitacion, { nullable: false })
  @JoinColumn({ name: 'tipo_habitacion_id' })
  tipoHabitacion: TipoHabitacion;

  @CreateDateColumn({ name: 'fecha_creacion' })
  fechaCreacion: Date;

  @UpdateDateColumn({ name: 'fecha_actualizacion' })
  fechaActualizacion: Date;
}