import express from "express";
import cors from "cors";
import invoicesRoutes from "./routes/invoices";
import statsRoutes from "./routes/stats";
import chatRoutes from "./routes/chat";
import trendsRoutes from "./routes/invoice-trends";
import vendorsTopRoutes from "./routes/vendors_top10";
import categoryRoutes from "./routes/category_spend";
import cashRoutes from "./routes/cash_outflow";

const app = express();
app.use(cors());
app.use(express.json());

app.use("/invoices", invoicesRoutes);
app.use("/stats", statsRoutes);
app.use("/chat-with-data", chatRoutes);
app.use("/invoice-trends", trendsRoutes);
app.use("/vendors/top10", vendorsTopRoutes);
app.use("/category-spend", categoryRoutes);
app.use("/cash-outflow", cashRoutes);

const port = process.env.PORT || 3001;
app.listen(port, ()=> console.log("API listening on", port));
