import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { auditService } from '../services/auditService.js';

export const listUsers = async (req, res, next) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    return ApiResponse.success(res, {
      message: 'Users retrieved successfully',
      data: users,
    });
  } catch (error) {
    next(error);
  }
};

export const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      throw ApiError.notFound('User not found');
    }
    return ApiResponse.success(res, {
      message: 'User retrieved successfully',
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

export const createUser = async (req, res, next) => {
  try {
    const { fullName, username, email, password, role } = req.body;

    const existingUser = await User.findOne({ username: username.toLowerCase() });
    if (existingUser) {
      throw ApiError.conflict('Username is already taken');
    }

    const passwordHash = await User.hashPassword(password);
    const user = await User.create({
      fullName,
      username: username.toLowerCase(),
      email: email || undefined,
      passwordHash,
      role: role || 'viewer',
    });

    await auditService.log({
      user: req.user._id,
      action: 'USER_CREATE',
      entityType: 'User',
      entityId: user._id,
      details: { username: user.username, role: user.role },
      req,
    });

    return ApiResponse.created(res, {
      message: 'User created successfully',
      data: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
};

export const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { fullName, email, password, role, isActive } = req.body;

    const user = await User.findById(id);
    if (!user) {
      throw ApiError.notFound('User not found');
    }

    // Protection rule: cannot change your own role
    if (role && req.user._id.toString() === id && role !== req.user.role) {
      throw ApiError.forbidden('You cannot change your own role');
    }

    // Protection rule: cannot deactivate the last admin
    if (isActive === false && user.role === 'admin') {
      const activeAdminCount = await User.countDocuments({ role: 'admin', isActive: true });
      if (activeAdminCount <= 1) {
        throw ApiError.badRequest('Cannot deactivate the last active administrator');
      }
    }

    if (fullName) user.fullName = fullName;
    if (email !== undefined) user.email = email || undefined;
    if (role) user.role = role;
    if (typeof isActive === 'boolean') user.isActive = isActive;
    if (password) {
      user.passwordHash = await User.hashPassword(password);
    }

    await user.save();

    return ApiResponse.success(res, {
      message: 'User updated successfully',
      data: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
};

export const deactivateUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (req.user._id.toString() === id) {
      throw ApiError.badRequest('You cannot deactivate your own account');
    }

    const user = await User.findById(id);
    if (!user) {
      throw ApiError.notFound('User not found');
    }

    if (user.role === 'admin') {
      const activeAdminCount = await User.countDocuments({ role: 'admin', isActive: true });
      if (activeAdminCount <= 1) {
        throw ApiError.badRequest('Cannot deactivate the last active administrator');
      }
    }

    user.isActive = false;
    await user.save();

    await auditService.log({
      user: req.user._id,
      action: 'USER_DEACTIVATE',
      entityType: 'User',
      entityId: user._id,
      details: { username: user.username },
      req,
    });

    return ApiResponse.success(res, {
      message: 'User deactivated successfully',
      data: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
};

export const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (req.user._id.toString() === id) {
      throw ApiError.badRequest('Vous ne pouvez pas supprimer votre propre compte');
    }

    const user = await User.findById(id);
    if (!user) {
      throw ApiError.notFound('Utilisateur introuvable');
    }

    if (user.role === 'admin') {
      const adminCount = await User.countDocuments({ role: 'admin', isActive: true });
      if (adminCount <= 1) {
        throw ApiError.badRequest('Impossible de supprimer le dernier administrateur actif');
      }
    }

    await User.findByIdAndDelete(id);

    return ApiResponse.success(res, {
      message: 'Utilisateur supprimé avec succès',
      data: { id },
    });
  } catch (error) {
    next(error);
  }
};
