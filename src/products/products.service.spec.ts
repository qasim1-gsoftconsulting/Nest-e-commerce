import { Test, TestingModule } from '@nestjs/testing';
import { ProductsService } from './products.service.js';
import { PrismaService } from '../database/prisma.service.js';

describe('ProductsService', () => {
  let service: ProductsService;

 const mockPrismaService = {
    db: {
      orm: {
        public: {
          Product: {},
        },
      },
    },
  };


  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ProductsService,
         {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],

    }).compile();

    service = module.get<ProductsService>(ProductsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
