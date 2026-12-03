//Imports
import express, { type Express } from "express";
import mongoose from "mongoose";
import cors from "cors";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import "dotenv/config";
import User from "./models/user";

//Main Variable
const server: Express = express();
const port: number = 3000;
const { MONGO_URI, JWT_SECRET } = process.env;

//Middleware
server.use(express.urlencoded({ extended: true }));
server.use(express.json());
server.use(cors());

//If either strings are not found in .env throw an error
if (!MONGO_URI || !JWT_SECRET) {
  throw new Error("Mongo Uri or JWT secret is not found in .env");
}

//Connect to DB and start server
mongoose
  .connect(MONGO_URI)
  .then(() =>
    server.listen(port, () =>
      console.log(`Connected to DB\nServer is listening on ${port}`),
    ),
  )
  .catch((error) => console.log(error));

//Routes
//GET Root route will redirect to /users

server.get("/", (request, response) => {
  response.redirect("/users");
});

//GET users route
server.get("/users", async (request, response) => {
  try {
    const users = await User.find();
    response.status(200).send(users);
  } catch (error) {
    console.log(error);
    response.status(500).send(error);
  }
});

//POST register route to create new users
server.post("/register", async (request, response) => {
  const { username, password } = request.body;
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({ username, password: hashedPassword });
    await newUser.save();
    response.status(200).send({ message: `User ${username} has been created` });
  } catch (error) {
    if (
      error instanceof mongoose.mongo.MongoServerError &&
      error.code === 11000
    ) {
      return response.status(409).send({ message: "Username already exists" }); //user conflic error 409
    }
  }
});

//POST Login route to authenticate users by finding their username
// then comparing their hash password with the password they entered to login
server.post("/login", async (request, response) => {
  const { username, password } = request.body;
  try {
    //First we check if the username entered exists on the DB
    const loginUser = await User.findOne({ username });
    if (!loginUser) {
      return response
        .status(400)
        .send({ message: "Incorrect username or password" });
    }
    //If the user exists, check if the passwords match (entered vs db)
    const matchPassword = await bcrypt.compare(password, loginUser.password);
    if (!matchPassword) {
      return response
        .status(400)
        .send({ message: "Incorrect username or password" });
    }
    //User is authenticated, create a unique jwt token to confirm the authenticity of the user
    const jwtToken = jwt.sign({ id: loginUser._id, username }, JWT_SECRET, {
      expiresIn: "1h",
    });
    return response
      .status(200)
      .send({ message: "User is Authenticated", token: jwtToken });
  } catch (error) {
    console.log(error);
    response.status(500).send(error);
  }
});
