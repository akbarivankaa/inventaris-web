
import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CategoriesController } from './categories.controller.js';
import { CategoriesService } from './categories.service.js';

const categoriesServiceMock = {
  findAll: vi.fn(),
  findOne: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
};

describe('CategoriesController', () => {
  let controller: CategoriesController;

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [CategoriesController],
      providers: [
        {
          provide: CategoriesService,
          useValue: categoriesServiceMock,
        },
      ],
    }).compile();

    controller = module.get<CategoriesController>(
      CategoriesController,
    );
  });

  it('controller berhasil dibuat', () => {
    expect(controller).toBeDefined();
  });

  it('findAll meneruskan hasil dari service', async () => {
    const data = [
      { id: '1', name: 'Minuman' },
    ];

    categoriesServiceMock.findAll.mockResolvedValue(data);

    await expect(controller.findAll()).resolves.toEqual(data);
    expect(categoriesServiceMock.findAll).toHaveBeenCalledOnce();
  });

  it('create meneruskan DTO ke service', async () => {
    const dto = { name: 'Makanan' };

    categoriesServiceMock.create.mockResolvedValue({
      id: '1',
      ...dto,
    });

    await controller.create(dto);

    expect(categoriesServiceMock.create).toHaveBeenCalledWith(dto);
  });
});
