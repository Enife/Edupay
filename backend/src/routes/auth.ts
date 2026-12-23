import bcrypt from "bcrypt";
import { Router } from "express";
import jwt, { type SignOptions } from "jsonwebtoken";
import { z } from "zod";
import { env } from "../config/env";
import { pool } from "../db/pool";
import type { JwtPayload, LoginResponse, UserRole } from "../types/edupay";

const router = Router();

const loginSchema = z.object({
  email: z.string().trim().email("Valid email is required"),
  password: z.string().min(1, "Password is required"),
});

interface UserLoginRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  association_id: string | null;
  association_name: string | null;
  is_active: boolean;
}

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);
    const normalizedEmail = email.toLowerCase();

    const result = await pool.query<UserLoginRow>(
      `
      SELECT
        u.id,
        u.name,
        u.email,
        u.password_hash,
        u.role,
        u.association_id,
        a.name AS association_name,
        u.is_active
      FROM users u
      LEFT JOIN associations a ON a.id = u.association_id
      WHERE LOWER(u.email) = $1
      LIMIT 1
      `,
      [normalizedEmail]
    );

    const user = result.rows[0];
    if (!user || !user.is_active) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }

    const passwordValid = await bcrypt.compare(password, user.password_hash);
    if (!passwordValid) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }

    const payload: JwtPayload = {
      sub: user.id,
      role: user.role,
      email: user.email,
      name: user.name,
      ...(user.association_id ? { associationId: user.association_id } : {}),
      ...(user.association_name ? { associationName: user.association_name } : {}),
    };

    const signOptions: SignOptions = {
      expiresIn: env.jwtExpiresIn as SignOptions["expiresIn"],
    };
    const token = jwt.sign(payload, env.jwtSecret, signOptions);

    const response: LoginResponse = {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        ...(user.association_id ? { associationId: user.association_id } : {}),
        ...(user.association_name ? { associationName: user.association_name } : {}),
      },
    };

    res.status(200).json(response);
  } catch (err) {
    next(err);
  }
});

export default router;
