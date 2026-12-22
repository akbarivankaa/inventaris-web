
import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProductsController } from './products.controller.js';
import { ProductsService } from './products.service.js';

const productsServiceMock = {
  findAll: vi.fn(),
  findOne: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
};

describe('ProductsController', () => {
  let controller: ProductsController;

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProductsController],
      providers: [
        {
          provide: ProductsService,
          useValue: productsServiceMock,
        },
      ],
    }).compile();

    controller = module.get<ProductsController>(ProductsController);
  });

  it('controller berhasil dibuat', () => {
    expect(controller).toBeDefined();
  });

  it('findAll meneruskan query ke service', async () => {
    const query = {
      search: 'teh',
      lowStock: true,
    };

    productsServiceMock.findAll.mockResolvedValue([]);

    await controller.findAll(query);

    expect(productsServiceMock.findAll).toHaveBeenCalledWith(query);
  });

  it('create meneruskan DTO ke service', async () => {
    const dto = {
      name: 'Teh Botol',
      sku: 'TB-001',
      price: 5000,
      stock: 3,
      categoryId: '11111111-1111-4111-8111-111111111111',
    };

    productsServiceMock.create.mockResolvedValue({
      id: '1',
      ...dto,
    });

    await controller.create(dto);

    expect(productsServiceMock.create).toHaveBeenCalledWith(dto);
  });

  it('remove meneruskan id ke service', async () => {
    productsServiceMock.remove.mockResolvedValue(undefined);

    await controller.remove('1');

    expect(productsServiceMock.remove).toHaveBeenCalledWith('1');
  });
});
