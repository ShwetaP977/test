import { NextFunction, Request, Response } from "express";
import { ZodSchema } from "zod";
import { BadRequestError } from "../utils/errors";

type Source = "body" | "query" | "params";

export function validate(schema: ZodSchema, source: Source = "body") {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const issue = result.error.issues[0];
      const field = issue?.path.join(".") ?? "input";
      next(new BadRequestError(`Invalid ${source}: ${field} - ${issue?.message ?? "invalid"}`));
      return;
    }
    // Overwrite with the parsed (and coerced) value.
    (req as unknown as Record<Source, unknown>)[source] = result.data;
    next();
  };
}
