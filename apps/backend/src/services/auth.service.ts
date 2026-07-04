import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../lib/jwt';
import { AppError } from '../middlewares/errorHandler';
import { config } from '../config/env';

const authUserSelect = {
  id: true,
  email: true,
  passwordHash: true,
  firstName: true,
  lastName: true,
  role: true,
  jobTitle: true,
  avatarUrl: true,
  brandId: true,
  brand: { select: { id: true, name: true } },
  isActive: true,
  createdAt: true,
} as const;

export class AuthService {
  async login(email: string, password: string) {
    const user = await prisma.user.findUnique({
      where: { email },
      select: authUserSelect,
    });

    if (!user || !user.isActive) {
      throw new AppError(401, 'Invalid credentials');
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) throw new AppError(401, 'Invalid credentials');

    // Issue tokens
    const accessToken = signAccessToken({
      sub: user.id,
      email: user.email,
      role: user.role,
      brandId: user.brandId,
    });

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    const dbRefresh = await prisma.refreshToken.create({
      data: { token: crypto.randomUUID(), userId: user.id, expiresAt },
    });

    const refreshToken = signRefreshToken({ sub: user.id, tokenId: dbRefresh.id });

    const { passwordHash: _, ...safeUser } = user;
    return { accessToken, refreshToken, user: safeUser };
  }

  async getCurrentUser(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: authUserSelect,
    });

    if (!user || !user.isActive) {
      throw new AppError(401, 'User account is unavailable');
    }

    const { passwordHash: _, ...safeUser } = user;
    return safeUser;
  }

  async refresh(refreshToken: string) {
    let payload;
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch {
      throw new AppError(401, 'Invalid refresh token');
    }

    const storedToken = await prisma.refreshToken.findUnique({
      where: { id: payload.tokenId },
      include: { user: true },
    });

    if (
      !storedToken ||
      storedToken.revokedAt ||
      storedToken.expiresAt < new Date() ||
      !storedToken.user.isActive
    ) {
      throw new AppError(401, 'Refresh token invalid or expired');
    }

    // Rotate: revoke old, issue new
    await prisma.refreshToken.update({
      where: { id: storedToken.id },
      data: { revokedAt: new Date() },
    });

    const newExpiresAt = new Date();
    newExpiresAt.setDate(newExpiresAt.getDate() + 7);

    const newDbRefresh = await prisma.refreshToken.create({
      data: { token: crypto.randomUUID(), userId: storedToken.userId, expiresAt: newExpiresAt },
    });

    const accessToken = signAccessToken({
      sub: storedToken.user.id,
      email: storedToken.user.email,
      role: storedToken.user.role,
      brandId: storedToken.user.brandId,
    });

    const newRefreshToken = signRefreshToken({
      sub: storedToken.userId,
      tokenId: newDbRefresh.id,
    });

    return { accessToken, refreshToken: newRefreshToken };
  }

  async logout(refreshToken: string) {
    try {
      const payload = verifyRefreshToken(refreshToken);
      await prisma.refreshToken.updateMany({
        where: { id: payload.tokenId },
        data: { revokedAt: new Date() },
      });
    } catch {
      // Silently ignore — token might already be invalid
    }
  }

  async logoutAll(userId: string) {
    await prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async updateProfile(
    userId: string,
    data: { firstName?: string; lastName?: string; jobTitle?: string | null }
  ) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new AppError(404, 'User not found');

    const updated = await prisma.user.update({
      where: { id: userId },
      data,
      select: authUserSelect,
    });

    const { passwordHash: _, ...safeUser } = updated;
    return safeUser;
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, passwordHash: true },
    });
    if (!user) throw new AppError(404, 'User not found');

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) throw new AppError(400, 'Current password is incorrect');

    const passwordHash = await bcrypt.hash(newPassword, config.bcrypt.rounds);
    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });
  }
}

export const authService = new AuthService();
