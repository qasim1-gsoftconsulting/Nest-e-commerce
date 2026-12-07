import {
  IsNotEmpty,
  IsString,
  MaxLength,
} from 'class-validator';

export class UpdateShippingAddressDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  shippingAddress!: string;
}