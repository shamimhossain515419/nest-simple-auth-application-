import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RegisterUserDto {
  @ApiProperty({ example: 'user@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'strongPassword123' })
  @IsString()
  @IsOptional()
  @MinLength(6)
  password?: string;

  @ApiProperty({ example: 'Md. Shamim ' })
  @IsString()
  @IsOptional()
  first_name: string;

  @ApiProperty({ example: 'Hossain' })
  @IsString()
  @IsOptional()
  last_name: string;

  @ApiProperty({ example: '012147477' })
  @IsString()
  @IsOptional()
  mobile: string;

  @ApiProperty({ example: 'Singra natore' })
  @IsString()
  @IsOptional()
  address: string;
}
