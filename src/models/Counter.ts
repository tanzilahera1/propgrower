import mongoose, { Schema, Model } from "mongoose";

export interface ICounterSchema {
  _id: string;
  seq: number;
}

const CounterSchema = new Schema<ICounterSchema>(
  {
    _id: { type: String, required: true },
    seq: { type: Number, required: true, default: 0 },
  },
  { collection: "counters" }
);

export const Counter: Model<ICounterSchema> =
  (mongoose.models.Counter as Model<ICounterSchema>) ||
  mongoose.model<ICounterSchema>("Counter", CounterSchema);

export default Counter;
