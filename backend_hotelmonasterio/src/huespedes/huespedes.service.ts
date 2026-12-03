
import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, QueryFailedError } from 'typeorm';

import { Huesped } from '../entities/huesped.entity';
import { CreateHuespedDto } from './dto/create-huesped.dto';
import { UpdateHuespedDto } from './dto/update-huesped.dto';

// MODIFICADO POR BRAYAN: validaciones y mensajes claros para huéspedes.
@Injectable()
export class HuespedesService {
  constructor(
    @InjectRepository(Huesped)
    private readonly huespedRepository: Repository<Huesped>,
  ) {}

  findAll() {
    return this.huespedRepository.find({
      order: { id: 'ASC' },
    });
  }

  async findOne(id: number) {
    const huesped = await this.huespedRepository.findOneBy({ id });

    if (!huesped) {
      throw new NotFoundException('No se encontró el huésped solicitado.');
    }

    return huesped;
  }

  async create(data: CreateHuespedDto) {
    const numeroDocumento = data.numeroDocumento?.trim();

    if (!numeroDocumento) {
      throw new BadRequestException(
        'El número de documento es obligatorio.',
      );
    }

    const existente = await this.huespedRepository.findOneBy({
      numeroDocumento,
    });

    if (existente) {
      throw new ConflictException(
        'Ya existe un huésped registrado con ese número de documento.',
      );
    }

    const huesped = this.huespedRepository.create({
      ...data,
      numeroDocumento,
    });

    try {
      return await this.huespedRepository.save(huesped);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error as any).driverError?.code === '23505'
      ) {
        throw new ConflictException(
          'Ya existe un huésped registrado con ese número de documento.',
        );
      }

      throw error;
    }
  }

  async update(id: number, data: UpdateHuespedDto) {
    const huesped = await this.findOne(id);

    if (data.numeroDocumento !== undefined) {
      const numeroDocumento = data.numeroDocumento?.trim();

      if (!numeroDocumento) {
        throw new BadRequestException(
          'El número de documento no puede estar vacío.',
        );
      }

      const existente = await this.huespedRepository.findOneBy({
        numeroDocumento,
      });

      if (existente && existente.id !== id) {
        throw new ConflictException(
          'Otro huésped ya tiene registrado ese número de documento.',
        );
      }

      huesped.numeroDocumento = numeroDocumento;
    }

    Object.assign(huesped, {
      ...data,
      ...(data.numeroDocumento !== undefined
        ? { numeroDocumento: data.numeroDocumento.trim() }
        : {}),
    });

    try {
      return await this.huespedRepository.save(huesped);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error as any).driverError?.code === '23505'
      ) {
        throw new ConflictException(
          'Ya existe un huésped registrado con ese número de documento.',
        );
      }

      throw error;
    }
  }

  // MODIFICADO POR BRAYAN: desactivación lógica para conservar el historial.
  async remove(id: number) {
    const huesped = await this.findOne(id);

    huesped.estado = false;
    await this.huespedRepository.save(huesped);

    return { mensaje: 'Huésped desactivado correctamente.' };
  }
}
