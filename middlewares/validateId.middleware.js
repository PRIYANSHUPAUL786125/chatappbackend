import { receiverIdSchema } from "../validators/chat.validators.js";
export const validateReceiverId = (req, res, next) => {
  const result = receiverIdSchema.safeParse(req.params);

  if (!result.success) {
    return res.status(400).json({
      errors: result.error.flatten(),
    });
  }

  next();
};