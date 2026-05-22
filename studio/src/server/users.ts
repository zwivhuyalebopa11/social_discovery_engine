import { db } from "@/lib/db";

export type DbUser = {
  id: string;
  email: string;
  password_hash: string;
  full_name: string | null;
  role: string;
};

export async function getUserByEmail(email: string): Promise<DbUser | null> {
  const result = await db.query(
    `
    select id, email, password_hash, full_name, role
    from users
    where email = $1
    limit 1
    `,
    [email.toLowerCase()]
  );

  return result.rows[0] ?? null;
}

export async function createUser(input: {
  fullName: string;
  email: string;
  passwordHash: string;
}) {
  const result = await db.query(
    `
    insert into users (full_name, email, password_hash)
    values ($1, $2, $3)
    returning id, email, full_name, role
    `,
    [input.fullName, input.email.toLowerCase(), input.passwordHash]
  );

  return result.rows[0];
}

export async function getUserById(id: string) {
  const result = await db.query(
    `
    select id, email, full_name, role, created_at
    from users
    where id = $1
    limit 1
    `,
    [id]
  );

  return result.rows[0] ?? null;
}