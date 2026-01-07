"use server";
import { dbConnect } from "@/lib/dbConnect";
import bcryptjs from "bcryptjs";
import { redirect } from "next/navigation";

export async function handleRegister(formData) {
  const name = formData.get("name");
  const email = formData.get("email");
  const contact = formData.get("contact");
  const nid = formData.get("nid");
  const password = formData.get("password");

  // Requirement: 6+ char, 1 uppercase, 1 lowercase
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z]).{6,}$/;
  if (!passwordRegex.test(password)) {
    return {
      error:
        "Password must be at least 6 characters with 1 uppercase and 1 lowercase letter.",
    };
  }

  const usersCollection = dbConnect("users");

  // Check if user exists
  const existingUser = await usersCollection.findOne({ email });
  if (existingUser) return { error: "User already exists." };

  const hashedPassword = await bcryptjs.hash(password, 10);

  await usersCollection.insertOne({
    name,
    email,
    contact,
    nid,
    password: hashedPassword,
    role: "user",
  });

  // Requirement: Redirect to Booking or Login after registration
  redirect("/login");
}
