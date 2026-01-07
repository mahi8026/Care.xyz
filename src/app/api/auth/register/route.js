import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import bcryptjs from "bcryptjs";

export async function POST(request) {
  try {
    const { name, email, nidNo, contact, password } = await request.json();

    // Validate required fields
    if (!name || !email || !nidNo || !contact || !password) {
      return NextResponse.json(
        { error: "All fields are required" },
        { status: 400 }
      );
    }

    // Validate password strength
    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters long" },
        { status: 400 }
      );
    }

    const hasUppercase = /[A-Z]/.test(password);
    const hasLowercase = /[a-z]/.test(password);

    if (!hasUppercase || !hasLowercase) {
      return NextResponse.json(
        {
          error:
            "Password must contain at least one uppercase and one lowercase letter",
        },
        { status: 400 }
      );
    }

    // Connect to database
    const usersCollection = dbConnect("users");

    // Check if user already exists
    const existingUser = await usersCollection.findOne({ email });
    if (existingUser) {
      return NextResponse.json(
        { error: "User with this email already exists" },
        { status: 400 }
      );
    }

    // Check if NID already exists
    const existingNID = await usersCollection.findOne({ nidNo });
    if (existingNID) {
      return NextResponse.json(
        { error: "User with this NID number already exists" },
        { status: 400 }
      );
    }

    // Hash password
    const hashedPassword = await bcryptjs.hash(password, 12);

    // Create user
    const newUser = {
      name,
      email: email.toLowerCase(),
      nidNo,
      contact,
      password: hashedPassword,
      createdAt: new Date(),
      updatedAt: new Date(),
      role: "user",
    };

    const result = await usersCollection.insertOne(newUser);

    return NextResponse.json(
      {
        message: "User created successfully",
        userId: result.insertedId,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Registration error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
