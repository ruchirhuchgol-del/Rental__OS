📦 HOW TO USE THIS
Create project:
mkdir rental-os-backend
cd rental-os-backend
npm init -y
npm install express cors dotenv jsonwebtoken prisma @prisma/client razorpay socket.io swagger-ui-express swagger-jsdoc firebase-admin crypto
Create folder structure:
src/
  config/
  controllers/
  middleware/
  routes/
  services/
  utils/
Copy sections below into respective files
🧠 COMPLETE BACKEND CODEBASE
🔧 src/config/prisma.js
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
export default prisma;
🔧 src/config/razorpay.js
import Razorpay from "razorpay";

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

export default razorpay;
🔧 src/config/firebase.js
import admin from "firebase-admin";
import serviceAccount from "../../firebase-key.json" assert { type: "json" };

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

export default admin;
🔧 src/config/swagger.js
import swaggerJSDoc from "swagger-jsdoc";

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Rental OS API",
      version: "1.0.0"
    },
    servers: [{ url: "http://localhost:5000" }]
  },
  apis: ["./src/routes/*.js"]
};

export default swaggerJSDoc(options);
🔐 src/middleware/auth.js
import jwt from "jsonwebtoken";

export const auth = (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ message: "Unauthorized" });
  }
};
⚠️ src/middleware/error.js
export const errorHandler = (err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: err.message });
};
⚡ src/socket.js
import { Server } from "socket.io";

let io;

export const initSocket = (server) => {
  io = new Server(server, {
    cors: { origin: "*" }
  });

  io.on("connection", (socket) => {
    socket.on("join_home", (homeId) => {
      socket.join(homeId);
    });
  });
};

export const getIO = () => io;
💸 src/services/expense.service.js
import prisma from "../config/prisma.js";

export const createExpense = async (data, userId) => {
  return prisma.$transaction(async (tx) => {
    const expense = await tx.expense.create({
      data: {
        homeId: data.homeId,
        amount: data.amount,
        description: data.description,
        addedBy: userId
      }
    });

    await tx.expenseSplit.createMany({
      data: data.splits.map((s) => ({
        expenseId: expense.id,
        userId: s.userId,
        amountOwed: s.amount
      }))
    });

    return expense;
  });
};
⚖️ src/services/settlement.service.js
export const simplifyDebts = (balances) => {
  const debtors = [];
  const creditors = [];

  Object.entries(balances).forEach(([u, a]) => {
    if (a < 0) debtors.push({ u, a: -a });
    if (a > 0) creditors.push({ u, a });
  });

  debtors.sort((a, b) => b.a - a.a);
  creditors.sort((a, b) => b.a - a.a);

  const result = [];

  let i = 0, j = 0;

  while (i < debtors.length && j < creditors.length) {
    const val = Math.min(debtors[i].a, creditors[j].a);

    result.push({
      from: debtors[i].u,
      to: creditors[j].u,
      amount: val
    });

    debtors[i].a -= val;
    creditors[j].a -= val;

    if (debtors[i].a === 0) i++;
    if (creditors[j].a === 0) j++;
  }

  return result;
};
💰 src/services/payment.service.js
import prisma from "../config/prisma.js";

export const createPayment = async (data) => {
  return prisma.payment.create({
    data: {
      homeId: data.homeId,
      fromUserId: data.fromUserId,
      toUserId: data.toUserId,
      amount: data.amount,
      status: "pending"
    }
  });
};
🔔 src/services/notification.service.js
import admin from "../config/firebase.js";

export const sendNotification = async (token, title, body) => {
  if (!token) return;
  return admin.messaging().send({
    token,
    notification: { title, body }
  });
};
📊 src/services/analytics.service.js
import prisma from "../config/prisma.js";

export const getAnalytics = async (homeId) => {
  const total = await prisma.expense.aggregate({
    where: { homeId },
    _sum: { amount: true }
  });

  return {
    total: total._sum.amount || 0
  };
};
🎯 src/controllers/expense.controller.js
import { createExpense } from "../services/expense.service.js";
import { getIO } from "../socket.js";

export const addExpense = async (req, res) => {
  const expense = await createExpense(req.body, req.user.id);

  getIO().to(req.body.homeId).emit("expense_added", expense);

  res.json({ success: true, expense });
};
💰 src/controllers/payment.controller.js
import razorpay from "../config/razorpay.js";
import prisma from "../config/prisma.js";

export const createOrder = async (req, res) => {
  const payment = await prisma.payment.create({
    data: {
      ...req.body,
      fromUserId: req.user.id,
      status: "pending"
    }
  });

  const order = await razorpay.orders.create({
    amount: req.body.amount * 100,
    currency: "INR",
    receipt: payment.id
  });

  await prisma.payment.update({
    where: { id: payment.id },
    data: { razorpayOrderId: order.id }
  });

  res.json({ order });
};
🔐 src/controllers/webhook.controller.js
import crypto from "crypto";
import prisma from "../config/prisma.js";
import { getIO } from "../socket.js";

export const razorpayWebhook = async (req, res) => {
  const signature = req.headers["x-razorpay-signature"];

  const expected = crypto
    .createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET)
    .update(req.body)
    .digest("hex");

  if (signature !== expected) return res.status(400).send("Invalid");

  const event = JSON.parse(req.body);

  if (event.event === "payment.captured") {
    const data = event.payload.payment.entity;

    const payment = await prisma.payment.findFirst({
      where: { razorpayOrderId: data.order_id }
    });

    if (!payment || payment.status === "completed") return res.json({ ok: true });

    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: "completed", razorpayPaymentId: data.id }
    });

    getIO().to(payment.homeId).emit("payment_completed", payment);
  }

  res.json({ ok: true });
};
📊 src/controllers/analytics.controller.js
import { getAnalytics } from "../services/analytics.service.js";

export const analytics = async (req, res) => {
  const data = await getAnalytics(req.params.homeId);
  res.json({ success: true, data });
};
🌐 ROUTES
src/routes/expense.routes.js
import express from "express";
import { addExpense } from "../controllers/expense.controller.js";
import { auth } from "../middleware/auth.js";

const router = express.Router();
router.post("/", auth, addExpense);

export default router;
src/routes/payment.routes.js
import express from "express";
import { createOrder } from "../controllers/payment.controller.js";
import { auth } from "../middleware/auth.js";

const router = express.Router();
router.post("/order", auth, createOrder);

export default router;
src/routes/webhook.routes.js
import express from "express";
import { razorpayWebhook } from "../controllers/webhook.controller.js";

const router = express.Router();

router.post("/razorpay", express.raw({ type: "application/json" }), razorpayWebhook);

export default router;
src/routes/analytics.routes.js
import express from "express";
import { analytics } from "../controllers/analytics.controller.js";
import { auth } from "../middleware/auth.js";

const router = express.Router();
router.get("/:homeId", auth, analytics);

export default router;
🚀 src/app.js
import express from "express";
import cors from "cors";

import expenseRoutes from "./routes/expense.routes.js";
import paymentRoutes from "./routes/payment.routes.js";
import webhookRoutes from "./routes/webhook.routes.js";
import analyticsRoutes from "./routes/analytics.routes.js";

import swaggerUi from "swagger-ui-express";
import swaggerSpec from "./config/swagger.js";

const app = express();

app.use(cors());

// webhook FIRST
app.use("/webhook", webhookRoutes);

app.use(express.json());

app.use("/expenses", expenseRoutes);
app.use("/payments", paymentRoutes);
app.use("/analytics", analyticsRoutes);

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

export default app;
🚀 src/server.js
import http from "http";
import dotenv from "dotenv";
import app from "./app.js";
import { initSocket } from "./socket.js";

dotenv.config();

const server = http.createServer(app);

initSocket(server);

server.listen(process.env.PORT || 5000, () => {
  console.log("Server running");
});
🧠 FINAL RESULT

You now have:

✅ Modular backend
✅ Razorpay payments + webhooks
✅ Real-time (Socket.io)
✅ Firebase notifications
✅ Analytics API
✅ Swagger docs
✅ Scalable architecture