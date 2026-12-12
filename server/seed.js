const mongoose = require("mongoose");
const dotenv = require("dotenv");
const bcrypt = require("bcryptjs");
const crypto = require("node:crypto");
const Event = require("./models/Event");
const User = require("./models/User");
const Booking = require("./models/Booking");
const Ticket = require("./models/Ticket");
const DemoSession = require("./models/DemoSession");
const Wishlist = require("./models/Wishlist");
const Waitlist = require("./models/Waitlist");
const OTP = require("./models/OTP");
const {
  allDemoEvents,
  demoUsers,
  demoBookings,
  validateDemoData,
} = require("./demoData");

dotenv.config();

function validateDatabaseConfiguration() {
  if (process.env.DEMO_DATABASE !== "true")
    throw new Error("Refusing to seed without DEMO_DATABASE=true.");
  if (!process.env.MONGO_URI)
    throw new Error(
      "MONGO_URI is required and must point to the dedicated demo database.",
    );
  const uri = new URL(process.env.MONGO_URI);
  const databaseName = uri.pathname.replace(/^\//, "").split("/")[0];
  if (
    process.env.DEMO_DATABASE_NAME !== "eventora_demo" ||
    databaseName !== "eventora_demo"
  ) {
    throw new Error(
      "DEMO_DATABASE_NAME and the MongoDB URI database must both be eventora_demo.",
    );
  }
}

function toEventFields(event) {
  const { seedKind, ...fields } = event;
  return fields;
}

async function upsertEvents() {
  const existing = await Event.find({
    demoId: { $in: allDemoEvents.map((event) => event.demoId) },
  })
    .select("demoId location date venue city organizer endDate image")
    .lean();
  const existingByDemoId = new Map(
    existing.map((event) => [event.demoId, event]),
  );
  const operations = allDemoEvents.map((event) => {
    const current = existingByDemoId.get(event.demoId);
    const locationParts = (current?.location || event.location)
      .split(",")
      .map((part) => part.trim());
    const metadata = {
      venue:
        current?.venue || locationParts.slice(0, -1).join(", ") || event.venue,
      city: current?.city || locationParts.at(-1) || event.city,
      organizer: current?.organizer || event.organizer,
      endDate:
        current?.endDate ||
        new Date((current?.date || event.date).getTime() + 3 * 60 * 60 * 1000),
      image: event.image,
    };
    const { venue, city, organizer, endDate, image, ...insertFields } =
      toEventFields(event);
    return {
      updateOne: {
        filter: { demoId: event.demoId },
        update: {
          $set: metadata,
          $setOnInsert: { ...insertFields, availableSeats: event.totalSeats },
        },
        upsert: true,
      },
    };
  });
  await Event.bulkWrite(operations, { ordered: true });
  const records = await Event.find({
    demoId: { $in: allDemoEvents.map((event) => event.demoId) },
  })
    .select(
      "_id demoId title date totalSeats availableSeats ticketPrice city category",
    )
    .lean();
  if (records.length !== 100)
    throw new Error(
      "The database did not return all 100 managed demonstration events.",
    );
  return new Map(records.map((event) => [event.demoId, event]));
}

async function upsertUsers() {
  const ids = demoUsers.map((user) => user.demoId);
  const emails = demoUsers.map((user) => user.email);
  const collisions = await User.find({ email: { $in: emails } })
    .select("email demoId")
    .lean();
  if (collisions.some((user) => !user.demoId || !ids.includes(user.demoId))) {
    throw new Error(
      "A reserved synthetic attendee email is already in use by an unmanaged account; refusing to overwrite it.",
    );
  }
  const existing = await User.find({ demoId: { $in: ids } })
    .select("demoId")
    .lean();
  const existingIds = new Set(existing.map((user) => user.demoId));
  const operations = [];
  for (const user of demoUsers) {
    if (existingIds.has(user.demoId)) continue;
    const password = crypto.randomBytes(32).toString("hex");
    const passwordHash = await bcrypt.hash(password, 10);
    operations.push({
      updateOne: {
        filter: { demoId: user.demoId },
        update: { $setOnInsert: { ...user, password: passwordHash } },
        upsert: true,
      },
    });
  }
  if (operations.length) await User.bulkWrite(operations, { ordered: true });
  const records = await User.find({ demoId: { $in: ids } })
    .select("_id demoId name email isDemo")
    .lean();
  if (records.length !== 120 || records.some((user) => !user.isDemo))
    throw new Error(
      "The database does not contain all locked synthetic attendees.",
    );
  return new Map(records.map((user) => [user.demoId, user]));
}

function inventoryTotals(bookings) {
  const totals = new Map();
  for (const booking of bookings) {
    if (booking.status !== "confirmed" && booking.status !== "pending")
      continue;
    const eventId = String(booking.eventId);
    totals.set(eventId, (totals.get(eventId) || 0) + (booking.quantity || 1));
  }
  return totals;
}

async function preflightBookings(eventByDemoId) {
  const eventIds = [...eventByDemoId.values()].map((event) => event._id);
  const existing = await Booking.find({ eventId: { $in: eventIds } })
    .select("demoId eventId status quantity")
    .lean();
  const existingDemoIds = new Set(
    existing.map((booking) => booking.demoId).filter(Boolean),
  );
  const reserved = inventoryTotals(existing);
  for (const planned of demoBookings) {
    if (
      existingDemoIds.has(planned.demoId) ||
      (planned.status !== "confirmed" && planned.status !== "pending")
    )
      continue;
    const event = eventByDemoId.get(planned.eventDemoId);
    const key = String(event._id);
    reserved.set(key, (reserved.get(key) || 0) + planned.quantity);
  }
  for (const event of eventByDemoId.values()) {
    if ((reserved.get(String(event._id)) || 0) > event.totalSeats) {
      throw new Error(
        `Existing bookings leave insufficient capacity for managed inventory on ${event.demoId || event.title}.`,
      );
    }
  }
}

async function upsertBookings(eventByDemoId, userByDemoId) {
  const operations = demoBookings.map((booking) => {
    const { userDemoId, eventDemoId, ...fields } = booking;
    const user = userByDemoId.get(userDemoId);
    const event = eventByDemoId.get(eventDemoId);
    if (!user || !event)
      throw new Error(`Missing managed booking reference: ${booking.demoId}`);
    return {
      updateOne: {
        filter: { demoId: booking.demoId },
        update: {
          $setOnInsert: { ...fields, userId: user._id, eventId: event._id },
        },
        upsert: true,
      },
    };
  });
  const result = await Booking.bulkWrite(operations, { ordered: true });
  const eventIds = [...eventByDemoId.values()].map((event) => event._id);
  const currentBookings = await Booking.find({ eventId: { $in: eventIds } })
    .select("eventId status quantity")
    .lean();
  const reserved = inventoryTotals(currentBookings);
  const inventoryUpdates = [];
  for (const event of eventByDemoId.values()) {
    const occupied = reserved.get(String(event._id)) || 0;
    if (occupied > event.totalSeats)
      throw new Error(
        `Seeded inventory exceeded capacity for ${event.demoId || event.title}.`,
      );
    inventoryUpdates.push({
      updateOne: {
        filter: { _id: event._id },
        update: { $set: { availableSeats: event.totalSeats - occupied } },
      },
    });
  }
  await Event.bulkWrite(inventoryUpdates, { ordered: true });
  return result;
}

async function upsertDemoTickets() {
  const bookings = await Booking.find({
    demoId: { $exists: true },
    status: "confirmed",
  })
    .select("_id eventId userId quantity")
    .lean();
  const operations = [];
  for (const booking of bookings)
    for (let seatIndex = 1; seatIndex <= booking.quantity; seatIndex += 1) {
      const ticketRef = `EV-${booking._id.toString().slice(-8).toUpperCase()}-${String(seatIndex).padStart(2, "0")}`;
      operations.push({
        updateOne: {
          filter: { bookingId: booking._id, seatIndex },
          update: {
            $setOnInsert: {
              ticketRef,
              bookingId: booking._id,
              eventId: booking.eventId,
              userId: booking.userId,
              seatIndex,
              isDemo: true,
              status: "issued",
            },
          },
          upsert: true,
        },
      });
    }
  if (operations.length) await Ticket.bulkWrite(operations, { ordered: true });
  return { bookings: bookings.length, tickets: operations.length };
}

async function seedDatabase() {
  if (process.argv.includes("--validate")) {
    const result = validateDemoData();
    console.log(
      `Validated ${result.events} events, ${result.categories} categories, ${result.users} synthetic users, and ${result.bookings} bookings.`,
    );
    return;
  }
  validateDatabaseConfiguration();
  validateDemoData();
  await mongoose.connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 10_000,
    maxPoolSize: 5,
  });
  try {
    if (mongoose.connection.db.databaseName !== "eventora_demo")
      throw new Error(
        "Connected database identity did not match eventora_demo.",
      );
    await Promise.all([
      Event.init(),
      User.init(),
      Booking.init(),
      Ticket.init(),
      DemoSession.init(),
      Wishlist.init(),
      Waitlist.init(),
      OTP.init(),
    ]);
    const eventByDemoId = await upsertEvents();
    const userByDemoId = await upsertUsers();
    await preflightBookings(eventByDemoId);
    const result = await upsertBookings(eventByDemoId, userByDemoId);
    const tickets = await upsertDemoTickets();
    console.log(
      `Managed data is ready. Matched ${result.matchedCount}, inserted ${result.upsertedCount} bookings; ${tickets.tickets} eligible fictional tickets for ${tickets.bookings} confirmed bookings; inventory reconciled.`,
    );
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  seedDatabase().catch(async () => {
    console.error(
      "Demo seed failed. Check the explicit eventora_demo configuration, data preflight, and database availability.",
    );
    if (mongoose.connection.readyState) await mongoose.disconnect();
    process.exitCode = 1;
  });
}

module.exports = {
  seedDatabase,
  validateDatabaseConfiguration,
  inventoryTotals,
};
