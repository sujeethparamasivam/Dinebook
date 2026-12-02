import User from '../models/User.js';

export default async function restaurantAdmin(req, res, next) {
  try {
    const user = await User.findById(req.user.id)
      .select('role restaurant')
      .populate('restaurant', 'name');

    if (!user || user.role !== 'admin') {
      return res.status(403).json({ message: 'Restaurant admin access required' });
    }
    if (!user.restaurant) {
      return res.status(403).json({ message: 'No restaurant is assigned to this admin account' });
    }

    req.restaurantAdmin = {
      id: user.restaurant._id.toString(),
      name: user.restaurant.name
    };
    next();
  } catch (error) {
    next(error);
  }
}
