
import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Habitacion } from '../entities/habitacion.entity';
import { TipoHabitacion } from '../entities/tipo-habitacion.entity';

// MODIFICADO POR BRAYAN: Validación de números únicos y estado inicial automático.
@Injectable()
export class HabitacionesService {
  constructor(
    @InjectRepository(Habitacion)
    private habitacionRepository: Repository<Habitacion>,

    @InjectRepository(TipoHabitacion)
    private tipoRepository: Repository<TipoHabitacion>,
  ) {}

  async findAll() {
    return this.habitacionRepository.find({
      relations: {
        tipoHabitacion: true,
      },
      order: { id: 'ASC' },
    });
  }

  async findOne(id: number) {
    const habitacion = await this.habitacionRepository.findOne({
      where: { id },
      relations: {
        tipoHabitacion: true,
      },
    });

    if (!habitacion) {
      throw new NotFoundException('Habitación no encontrada.');
    }

    return habitacion;
  }

  // MODIFICADO POR BRAYAN: Comprobar que el número no esté registrado.
  private async validarNumeroDisponible(numero: string, idActual?: number) {
    if (!numero) {
      throw new BadRequestException(
        'Debes ingresar el número de habitación.',
      );
    }

    const existente = await this.habitacionRepository.findOneBy({ numero });

    if (existente && existente.id !== idActual) {
      throw new ConflictException(
        `El número de habitación ${numero} ya está registrado. Ingresa otro número.`,
      );
    }
  }

  // MODIFICADO POR BRAYAN: Registrar habitación con estado disponible automáticamente.
  async create(data: any) {
    const numero = String(data.numero || '').trim();

    await this.validarNumeroDisponible(numero);

    const piso = Number(data.piso);

    if (!Number.isInteger(piso) || piso < 0) {
      throw new BadRequestException(
        'Debes ingresar un número de piso válido.',
      );
    }

    const tipo = await this.tipoRepository.findOneBy({
      id: Number(data.tipoHabitacionId),
    });

    if (!tipo) {
      throw new NotFoundException(
        'El tipo de habitación seleccionado no existe.',
      );
    }

    const habitacion = this.habitacionRepository.create({
      numero,
      piso,
      estado: 'disponible',
      observaciones: data.observaciones || null,
      tipoHabitacion: tipo,
    });

    try {
      return await this.habitacionRepository.save(habitacion);
    } catch (error: any) {
      if (error?.code === '23505') {
        throw new ConflictException(
          `El número de habitación ${numero} ya está registrado.`,
        );
      }

      throw error;
    }
  }

  // MODIFICADO POR BRAYAN: Validaciones al actualizar una habitación.
  async update(id: number, data: any) {
    const habitacion = await this.findOne(id);

    if (data.numero !== undefined) {
      const numero = String(data.numero).trim();

      await this.validarNumeroDisponible(numero, id);
      habitacion.numero = numero;
    }

    if (data.tipoHabitacionId !== undefined) {
      const tipo = await this.tipoRepository.findOneBy({
        id: Number(data.tipoHabitacionId),
      });

      if (!tipo) {
        throw new NotFoundException(
          'El tipo de habitación seleccionado no existe.',
        );
      }

      habitacion.tipoHabitacion = tipo;
    }

    if (data.piso !== undefined) {
      const piso = Number(data.piso);

      if (!Number.isInteger(piso) || piso < 0) {
        throw new BadRequestException(
          'Debes ingresar un número de piso válido.',
        );
      }

      habitacion.piso = piso;
    }

    if (data.estado !== undefined) {
      const estadosPermitidos = ['disponible', 'ocupada', 'reservada'];

      if (!estadosPermitidos.includes(data.estado)) {
        throw new BadRequestException(
          'El estado seleccionado no es válido.',
        );
      }

      habitacion.estado = data.estado;
    }

    if (data.observaciones !== undefined) {
      habitacion.observaciones = data.observaciones;
    }

    try {
      return await this.habitacionRepository.save(habitacion);
    } catch (error: any) {
      if (error?.code === '23505') {
        throw new ConflictException(
          'El número de habitación ya está registrado.',
        );
      }

      throw error;
    }
  }

  async remove(id: number) {
    const habitacion = await this.findOne(id);
    await this.habitacionRepository.remove(habitacion);

    return {
      mensaje: 'Habitación eliminada correctamente.',
    };
  }
}
