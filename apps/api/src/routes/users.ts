import { Hono } from "hono";
import { eq } from "drizzle-orm";
import { db } from "../db/index";
import { users } from "../db/schema";

const usersRoute = new Hono()
  .get("/", async (c) => {
    const allUsers = await db.select().from(users);
    return c.json({ users: allUsers });
  })
  .get("/:id", async (c) => {
    const id = c.req.param("id");
    const [user] = await db.select().from(users).where(eq(users.id, id));

    if (!user) {
      return c.json({ error: "User not found" }, 404);
    }

    return c.json({ user });
  });

export default usersRoute;
