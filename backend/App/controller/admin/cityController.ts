import { Request, Response } from 'express';
import City from '../../model/City';
import { response } from '../../../Helpers/response';
import { Op } from "sequelize";

export const createCity = async (req: Request, res: Response): Promise<any> => {
  try {
    const { name, countryCode, isActive } = req.body || {};
    if (!name || !countryCode) {
      return response(req, res, [], 'name and countryCode are required', 400);
    }

    // Check if a city with the same name and countryCode already exists
    const existingCity = await City.findOne({
      where: { name, countryCode: String(countryCode).toUpperCase() }
    });

    if (existingCity) {
      return response(req, res, [], 'City with the same name and countryCode already exists', 400);
    }

    const city = await City.create({ 
      name, 
      countryCode: String(countryCode).toUpperCase(), 
      isActive: isActive !== false 
    });
    return response(req, res, [city], 'City created successfully', 201);
  } catch (err) {
    console.error('createCity error:', err);
    return response(req, res, [err], 'Internal server error', 500);
  }
};

export const listCities = async (req: Request, res: Response): Promise<any> => {
  try {
    const { countryCode, activeOnly } = req.body || {};
    const where: any = {};
    if (countryCode) where.countryCode = String(countryCode).toUpperCase();
    if (activeOnly) where.isActive = true;
    const cities = await City.findAll({ where, order: [['name', 'ASC']] });
    return response(req, res, cities, 'Cities fetched successfully', 200);
  } catch (err) {
    console.error('listCities error:', err);
    return response(req, res, [err], 'Internal server error', 500);
  }
};

export const updateCity = async (req: Request, res: Response): Promise<any> => {
  try {
    const { id } = req.params;
    const { name, countryCode, isActive } = req.body || {};
    const city = await City.findByPk(Number(id));
    if (!city) return response(req, res, [], 'City not found', 404);

    // Check if the updated city name and countryCode already exist (except for the current city)
    const existingCity = await City.findOne({
      where: {
        name,
        countryCode: String(countryCode).toUpperCase(),
        id: { [Op.ne]: city.id }
      }
    });

    if (existingCity) {
      return response(req, res, [], 'City with the same name and countryCode already exists', 400);
    }

    if (name !== undefined) city.name = name;
    if (countryCode !== undefined) city.countryCode = String(countryCode).toUpperCase();
    if (isActive !== undefined) city.isActive = Boolean(isActive);

    await city.save();
    return response(req, res, [city], 'City updated successfully', 200);
  } catch (err) {
    console.error('updateCity error:', err);
    return response(req, res, [err], 'Internal server error', 500);
  }
};


export const deleteCity = async (req: Request, res: Response): Promise<any> => {
  try {
    const { id } = req.params;
    const city = await City.findByPk(Number(id));
    if (!city) return response(req, res, [], 'City not found', 404);
    await city.destroy();
    return response(req, res, [], 'City deleted successfully', 200);
  } catch (err) {
    console.error('deleteCity error:', err);
    return response(req, res, [err], 'Internal server error', 500);
  }
};


