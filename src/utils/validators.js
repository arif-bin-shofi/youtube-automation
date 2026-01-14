import Joi from 'joi';

export const videoUrlSchema = Joi.object({
  url: Joi.string()
    .uri()
    .pattern(/youtube\.com|youtu\.be/)
    .required()
    .messages({
      'string.uri': 'Invalid URL format',
      'string.pattern.base': 'URL must be a YouTube link'
    })
});

export const bulkUrlsSchema = Joi.object({
  urls: Joi.array()
    .items(Joi.string().uri().pattern(/youtube\.com|youtu\.be/))
    .min(1)
    .max(100)
    .required()
    .messages({
      'array.min': 'At least one URL is required',
      'array.max': 'Maximum 100 URLs allowed'
    })
});

export const paginationSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  sortBy: Joi.string().valid('publishedAt', 'viewCount', 'likeCount', 'createdAt').default('publishedAt'),
  order: Joi.string().valid('asc', 'desc').default('desc')
});

export const searchSchema = Joi.object({
  query: Joi.string().min(1).max(100).required(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(20)
});