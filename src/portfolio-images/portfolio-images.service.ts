import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { PortfolioImage } from './entities/portfolio-image.entity';
import { Repository } from 'typeorm';
import { User } from 'src/users/entities/user.entity';
import * as path from 'path';
import * as fs from 'fs';
import { RearrangeImageRepositoryDto } from './dto/rearrange-image-dto';
import { UpdatePortfolioImageDto } from './dto/update-portfolio-image.dto';

@Injectable()
export class PortfolioImagesService {
  constructor(
    @InjectRepository(PortfolioImage)
    private portfolioImageRepository: Repository<PortfolioImage>,
  ) {}

  async uploadMultipleImages(user: User, images: Express.Multer.File[]) {
    const savedImages: PortfolioImage[] = [];
    for (let index = 0; index < images.length; index++) {
      const imageFile = images[index];

      // Check if an image exists at this position
      let existingImage: PortfolioImage | null =
        await this.portfolioImageRepository.findOne({
          where: { user: { id: user.id }, position: index },
        });

      if (existingImage) {
        // Delete old image
        if (existingImage.image_url) {
          try {
            const imagePath = path.resolve(
              __dirname,
              '..',
              existingImage.image_url,
            );
            if (fs.existsSync(imagePath)) {
              fs.unlinkSync(imagePath);
              console.log('Old image deleted:', imagePath);
            }
          } catch (error) {
            console.error('Error deleting old image file:', error);
          }
        }

        // Update existing image
        existingImage.image_url = imageFile.path;
        await this.portfolioImageRepository.save(existingImage);
        savedImages.push(existingImage);
      } else {
        // Insert new image
        const newImage = this.portfolioImageRepository.create({
          user: { id: user.id },
          image_url: imageFile.path,
          position: index,
        });

        await this.portfolioImageRepository.save(newImage);
        if (newImage.is_locked) newImage.image_url = 'locked';
        savedImages.push(newImage);
      }
    }
    return { images: savedImages };
  }

  async findOne(where: any) {
    return await this.portfolioImageRepository.findOne(where);
  }

  async updateImage(
    id: number,
    user: User,
    image: Express.Multer.File,
    body: UpdatePortfolioImageDto,
  ) {
    const { position } = body;
    if (!image) throw new BadRequestException('Image is required!');
    const portfolioImage = await this.findOne({
      where: { id, user: { id: user.id } },
    });
    if (!portfolioImage) throw new NotFoundException('Image not found');
    if (portfolioImage) {
      // Delete old image from file system
      if (portfolioImage.image_url) {
        try {
          const imagePath = path.resolve(
            __dirname,
            '..',
            portfolioImage.image_url,
          );
          if (fs.existsSync(imagePath)) {
            fs.unlinkSync(imagePath);
            console.log('Old image deleted:', imagePath);
          }
        } catch (error) {
          console.error('Error deleting old image file:', error);
        }
      }
    }

    const updatedImage = await this.portfolioImageRepository.save({
      ...portfolioImage,
      image_url: image.path,
    });
    if (updatedImage.is_locked) updatedImage.image_url = 'locked';
    return updatedImage;
  }

  async addImage(
    user: User,
    image: Express.Multer.File,
    body: UpdatePortfolioImageDto,
  ) {
    const { position } = body;
    if (!image) throw new BadRequestException('Image is required!');

    const existingImage = await this.findOne({
      where: { position, user: { id: user.id } },
    });

    if (existingImage) {
      // Delete old image from file system
      if (existingImage.image_url) {
        try {
          const imagePath = path.resolve(
            __dirname,
            '..',
            existingImage.image_url,
          );
          if (fs.existsSync(imagePath)) {
            fs.unlinkSync(imagePath);
          }
        } catch (error) {
          console.error('Error deleting old image file:', error);
        }
      }

      // Update existing image with new file
      existingImage.image_url = image.path;
      const updatedImage =
        await this.portfolioImageRepository.save(existingImage);
      if (updatedImage.is_locked) updatedImage.image_url = 'locked';
      return updatedImage;
    }

    // Create new image if none exists at this position
    const newImage = await this.portfolioImageRepository.save({
      image_url: image.path,
      position,
      user,
    });
    if (newImage.is_locked) newImage.image_url = 'locked';
    return newImage;
  }

  async updateImagePosition(
    id: number,
    user: User,
    body: RearrangeImageRepositoryDto,
  ) {
    const imageToMove = await this.findOne({
      where: { id, user: { id: user.id } }, // Ensure user owns the image
    });
    if (!imageToMove) throw new NotFoundException('Image not found');

    const images = await this.portfolioImageRepository.find({
      where: { user: { id: user.id } },
      order: { position: 'ASC' },
    });

    // Remove the image to move from the list
    const filteredImages = images.filter((img) => img.id !== id);
    // Ensure position is within bounds
    const newPosition = Math.max(
      0,
      Math.min(body.position, filteredImages.length),
    );

    // Insert image at the new position
    filteredImages.splice(newPosition, 0, imageToMove);

    // Update positions in DB using a transaction (better performance)
    await this.portfolioImageRepository.manager.transaction(
      async (transactionalEntityManager) => {
        for (let i = 0; i < filteredImages.length; i++) {
          await transactionalEntityManager.update(
            PortfolioImage,
            filteredImages[i].id,
            {
              position: i, // Ensure positions are sequential (starting from 1)
            },
          );
        }
      },
    );

    return this.findAll(user);
  }

  async findAll(user: User) {
    return await this.portfolioImageRepository.find({
      where: { user: { id: user.id } },
      order: { position: 'ASC' },
    });
  }

  async remove(id: number) {
    const existingImage = await this.findOne({
      where: { id },
    });

    if (existingImage) {
      console.log(existingImage);
      if (existingImage.image_url) {
        console.log(existingImage.image_url);
        try {
          const imagePath = path.resolve(
            __dirname,
            '..',
            existingImage.image_url,
          );

          if (fs.existsSync(imagePath)) {
            fs.unlinkSync(imagePath);
            console.log('Old image deleted:', imagePath);
          }
        } catch (error) {
          console.error('Error deleting old image file:', error);
        }
      }
    }
    await this.portfolioImageRepository.delete(id);
  }

  async changeVisibility(user: User, id: number) {
    const portfolioImage = await this.findOne({ where: { id } });
    if (!portfolioImage)
      throw new NotFoundException('Portfolio image not found');
    portfolioImage.is_locked = !portfolioImage.is_locked;
    const updatedImage =
      await this.portfolioImageRepository.save(portfolioImage);
    if (updatedImage.is_locked) updatedImage.image_url = 'locked';
    return updatedImage;
  }
}
