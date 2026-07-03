import { Router, type IRouter } from "express";
import healthRouter from "./health";
import tasksRouter from "./tasks";
import capacityRouter from "./capacity";
import insightsRouter from "./insights";

const router: IRouter = Router();

router.use(healthRouter);
router.use(tasksRouter);
router.use(capacityRouter);
router.use(insightsRouter);

export default router;
