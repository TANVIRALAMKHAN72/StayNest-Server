// const express = require('express');
// const cors = require('cors');
// require('dotenv').config();
// const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');

// const app = express();
// const port = process.env.PORT || 3000;

// // Middleware
// app.use(cors());
// app.use(express.json()); // to parse JSON request bodies

// const data = require('./apartments.json');

// const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASSWORD}@nexus0.ytaptl9.mongodb.net/?retryWrites=true&w=majority&appName=Nexus0`;

// const client = new MongoClient(uri, {
//   serverApi: {
//     version: ServerApiVersion.v1,
//     strict: true,
//     deprecationErrors: true,
//   }
// });

// let usersCollection;
// let apartmentCollection;
// let agreementsCollection;

// async function run() {
//   try {
//     await client.connect();
//     const db = client.db("StayNest");
//   usersCollection = db.collection("users");
//     apartmentCollection = db.collection("apartments");
//     agreementsCollection = db.collection("agreements");


//     const count = await apartmentCollection.estimatedDocumentCount();
//     if (count === 0) {
//       await apartmentCollection.insertMany(data);
//       console.log('✅ Apartment data inserted.');
//     } else {
//       console.log('ℹ️ Apartment data already exists.');
//     }

//     // Ping test
//     await db.command({ ping: 1 });
//     console.log("✅ Connected to MongoDB");
//   } catch (err) {
//     console.error(err);
//   }
// }


// // Inside your Express server

// app.get('/api/apartments', async (req, res) => {
//   try {
//     const page = parseInt(req.query.page) || 1;
//     const minRent = parseInt(req.query.minRent) || 0;
//     const maxRent = parseInt(req.query.maxRent) || 1000000;
//     const limit = 6;
//     const skip = (page - 1) * limit;

//     const db = client.db("StayNest");
//     const apartmentCollection = db.collection("apartments");

//     const filter = { rent: { $gte: minRent, $lte: maxRent } };

//     const apartments = await apartmentCollection.find(filter).skip(skip).limit(limit).toArray();
//     const total = await apartmentCollection.countDocuments(filter);

//     res.send({ apartments, total });
//   } catch (error) {
//     console.error(error);
//     res.status(500).send({ message: "Error fetching apartments" });
//   }
// });

// app.post('/api/agreements', async (req, res) => {
//   try {
//     const agreement = req.body;

//     // তুমি চাইলে এখানে validate করতে পারো যেমন userEmail, apartmentNo প্রভৃতি আছে কিনা

//     const result = await agreementsCollection.insertOne(agreement);
//     res.send({ insertedId: result.insertedId });
//   } catch (error) {
//     console.error(error);
//     res.status(500).send({ message: 'Error creating agreement' });
//   }
// });

// // GET apartment by ID (new route)
// app.get('/api/apartments/:id', async (req, res) => {
//   try {
//     const id = req.params.id;
//     const db = client.db("StayNest");
//     const apartmentCollection = db.collection("apartments");

//     const apartment = await apartmentCollection.findOne({ _id: new ObjectId(id) });

//     if (!apartment) {
//       return res.status(404).send({ message: 'Apartment not found' });
//     }

//     res.send(apartment);
//   } catch (error) {
//     console.error(error);
//     res.status(500).send({ message: 'Error fetching apartment' });
//   }
// });


//     // ইউজার রেজিস্টার করার জন্য POST API
//     app.post('/users', async (req, res) => {
//       const user = req.body;
//       // default role "user"
//       user.role = 'user';

//       try {
//         // আগে দেখো ইমেইল ডুপ্লিকেট আছে কিনা
//         const existingUser = await usersCollection.findOne({ email: user.email });
//         if (existingUser) {
//           return res.status(409).send({ message: 'User already exists' });
//         }

//         const result = await usersCollection.insertOne(user);
//         res.status(201).send(result);
//       } catch (err) {
//         res.status(500).send({ message: 'Error creating user' });
//       }
//     });

//     // ইউজারের role update করার PUT API
//     app.put('/users/:email/role', async (req, res) => {
//       const email = req.params.email;
//       const { role } = req.body;

//       if (!['user', 'member', 'admin'].includes(role)) {
//         return res.status(400).send({ message: 'Invalid role' });
//       }

//       try {
//         const result = await usersCollection.updateOne(
//           { email },
//           { $set: { role } }
//         );

//         if (result.modifiedCount === 0) {
//           return res.status(404).send({ message: 'User not found or role unchanged' });
//         }

//         res.send({ message: 'Role updated successfully' });
//       } catch (error) {
//         res.status(500).send({ message: 'Error updating role' });
//       }
//     });

//     // ইউজার লিস্ট পাওয়ার GET API (admin panel এ ইউজার দেখার জন্য)
//     app.get('/users', async (req, res) => {
//       try {
//         const users = await usersCollection.find().toArray();
//         res.send(users);
//       } catch (err) {
//         res.status(500).send({ message: 'Error fetching users' });
//       }
//     });



// run().catch(console.dir);

// // Sample Route
// app.get('/', (req, res) => {
//   res.send('StayNest Server is running!');
// });

// // Start server
// app.listen(port, () => {
//   console.log(`Server is running on port ${port}`);
// });





const express = require('express');
const cors = require('cors');
require('dotenv').config(); // dotenv সবার উপরে রাখুন
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');

// --- নতুন লাইন: Stripe SDK ইম্পোর্ট ও ইনিশিয়ালাইজ করুন ---
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json()); // to parse JSON request bodies

const data = require('./apartments.json'); // Make sure this file exists and contains apartment data

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASSWORD}@nexus0.ytaptl9.mongodb.net/?retryWrites=true&w=majority&appName=Nexus0`;

const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});

let usersCollection;
let apartmentCollection;
let agreementsCollection;
let announcementsCollection;
let couponsCollection;
let paymentsCollection;

async function run() {
    try {
        await client.connect();
        const db = client.db("StayNest");
        usersCollection = db.collection("users");
        apartmentCollection = db.collection("apartments");
        agreementsCollection = db.collection("agreements");
        announcementsCollection = db.collection("announcements");
        couponsCollection = db.collection("coupons");
        paymentsCollection = db.collection("payments"); // Initialize paymentsCollection here

        const count = await apartmentCollection.estimatedDocumentCount();
        if (count === 0) {
            await apartmentCollection.insertMany(data);
            console.log('✅ Apartment data inserted.');
        } else {
            console.log('ℹ️ Apartment data already exists.');
        }

        // Ping test
        // await db.command({ ping: 1 });
        console.log("✅ Connected to MongoDB");

        // --- API Endpoints ---

        // 1. Apartments
        app.get('/api/apartments', async (req, res) => {
            try {
                const page = parseInt(req.query.page) || 1;
                const minRent = parseInt(req.query.minRent) || 0;
                const maxRent = parseInt(req.query.maxRent) || 1000000;
                const limit = 6;
                const skip = (page - 1) * limit;

                const filter = { rent: { $gte: minRent, $lte: maxRent } };

                const apartments = await apartmentCollection.find(filter).skip(skip).limit(limit).toArray();
                const total = await apartmentCollection.countDocuments(filter);

                res.send({ apartments, total });
            } catch (error) {
                console.error(error);
                res.status(500).send({ message: "Error fetching apartments" });
            }
        });

        app.get('/api/apartments/:id', async (req, res) => {
            try {
                const id = req.params.id;
                const apartment = await apartmentCollection.findOne({ _id: new ObjectId(id) });

                if (!apartment) {
                    return res.status(404).send({ message: 'Apartment not found' });
                }
                res.send(apartment);
            } catch (error) {
                console.error(error);
                res.status(500).send({ message: 'Error fetching apartment' });
            }
        });

        // 2. Users (Authentication and Role Management)
        app.post('/users', async (req, res) => {
            const user = req.body;
            // default role "user" for new registrations
            user.role = 'user';

            try {
                const existingUser = await usersCollection.findOne({ email: user.email });
                if (existingUser) {
                    return res.status(409).send({ message: 'User already exists' });
                }
                const result = await usersCollection.insertOne(user);
                res.status(201).send(result);
            } catch (err) {
                res.status(500).send({ message: 'Error creating user' });
            }
        });

        // GET user by email (for client-side role checking)
        app.get('/users/:email', async (req, res) => {
            try {
                const email = req.params.email;
                const user = await usersCollection.findOne({ email: email });
                if (!user) {
                    return res.status(404).send({ message: 'User not found' });
                }
                res.send(user);
            } catch (err) {
                console.error(err);
                res.status(500).send({ message: 'Error fetching user data' });
            }
        });


        // ইউজার লিস্ট পাওয়ার GET API (admin panel এ ইউজার দেখার জন্য)
        app.get('/users', async (req, res) => {
            try {
                // Warning: This route is now unprotected. Any client can fetch all users.
                const users = await usersCollection.find().toArray();
                res.send(users);
            } catch (err) {
                res.status(500).send({ message: 'Error fetching users' });
            }
        });

        // ইউজারের role update করার PUT API (Admin's Manage Members)
        app.patch('/users/:email/role', async (req, res) => { // Changed to PATCH for partial update
            const email = req.params.email;
            const { role } = req.body;

            if (!['user', 'member', 'admin'].includes(role)) {
                return res.status(400).send({ message: 'Invalid role' });
            }

            try {
                const result = await usersCollection.updateOne(
                    { email },
                    { $set: { role } }
                );

                if (result.modifiedCount === 0) {
                    return res.status(404).send({ message: 'User not found or role unchanged' });
                }

                res.send({ message: 'Role updated successfully' });
            } catch (error) {
                console.error(error);
                res.status(500).send({ message: 'Error updating role' });
            }
        });

        // 3. Agreements
        app.post('/api/agreements', async (req, res) => {
            try {
                const agreement = req.body;
                agreement.status = 'pending'; // Default status
                agreement.requestDate = new Date(); // Add request date

                // Check if user already has a pending or accepted agreement
                const existingAgreement = await agreementsCollection.findOne({
                    userEmail: agreement.userEmail,
                    status: { $in: ['pending', 'accepted'] }
                });

                if (existingAgreement) {
                    return res.status(400).send({ message: 'You already have a pending or accepted agreement.' });
                }

                const result = await agreementsCollection.insertOne(agreement);
                res.status(201).send({ insertedId: result.insertedId, message: "Agreement request submitted successfully!" });
            } catch (error) {
                console.error(error);
                res.status(500).send({ message: 'Error creating agreement request' });
            }
        });

        // Get all agreement requests (Admin)
        app.get('/api/agreements', async (req, res) => {
            try {
                // Warning: This route is now unprotected. Any client can fetch all pending agreements.
                const agreements = await agreementsCollection.find({ status: 'pending' }).toArray();
                res.send(agreements);
            } catch (error) {
                console.error(error);
                res.status(500).send({ message: 'Error fetching agreement requests' });
            }
        });

        // Update agreement status (Accept/Reject) - Admin
        app.patch('/api/agreements/:id', async (req, res) => {
            try {
                const id = req.params.id;
                const { status, userEmail, floorNo, blockName, apartmentNo, rent } = req.body;

                console.log("Rent received on server (PATCH route):", rent);

                if (!['accepted', 'rejected'].includes(status)) {
                    return res.status(400).send({ message: 'Invalid status provided.' });
                }

                if (status === 'accepted') {
                    const parsedRent = parseFloat(rent);
                    if (isNaN(parsedRent)) {
                        console.warn(`সতর্কতা: ইউজার ${userEmail} এর জন্য প্রাপ্ত রেন্টের মান অবৈধ (${rent}), এটি NaN এ পার্স করা হয়েছে।`);
                    }

                    await usersCollection.updateOne(
                        { email: userEmail },
                        {
                            $set: {
                                role: 'member',
                                agreementAcceptDate: new Date(),
                                rentedApartmentInfo: { floorNo, blockName, apartmentNo, rent: parsedRent }
                            }
                        }
                    );
                    res.send({ message: 'Agreement accepted and user role updated to member!' });
                } else {
                    // If rejected, just acknowledge
                    res.send({ message: 'Agreement rejected.' });
                }

                // **এখানে পরিবর্তন করা হয়েছে: deleteOne লাইনটি if/else ব্লকের বাইরে আনা হয়েছে**
                await agreementsCollection.deleteOne({ _id: new ObjectId(id) });


            } catch (error) {
                console.error(error);
                res.status(500).send({ message: 'Error processing agreement request' });
            }
        });


        // 4. Announcements
        app.post('/api/announcements', async (req, res) => {
            try {
                // Warning: This route is now unprotected. Any client can make announcements.
                const announcement = req.body;
                announcement.timestamp = new Date(); // Add timestamp
                const result = await announcementsCollection.insertOne(announcement);
                res.status(201).send({ insertedId: result.insertedId, message: 'Announcement created successfully!' });
            } catch (error) {
                console.error(error);
                res.status(500).send({ message: 'Error creating announcement' });
            }
        });

        app.get('/api/announcements', async (req, res) => {
            try {
                const announcements = await announcementsCollection.find().sort({ timestamp: -1 }).toArray(); // Latest first
                res.send(announcements);
            } catch (error) {
                console.error(error);
                res.status(500).send({ message: 'Error fetching announcements' });
            }
        });

        // 5. Coupons
        app.post('/api/coupons', async (req, res) => {
            try {
                // Warning: This route is now unprotected. Any client can add coupons.
                const coupon = req.body;
                // Add validation if needed (e.g., unique coupon code)
                const result = await couponsCollection.insertOne(coupon);
                res.status(201).send({ insertedId: result.insertedId, message: 'Coupon added successfully!' });
            } catch (error) {
                console.error(error);
                res.status(500).send({ message: 'Error adding coupon' });
            }
        });

        app.get('/api/coupons', async (req, res) => {
            try {
                const coupons = await couponsCollection.find().toArray();
                res.send(coupons);
            } catch (error) {
                console.error(error);
                res.status(500).send({ message: 'Error fetching coupons' });
            }
        });

        // Challenge Task: Update Coupon Availability
        app.patch('/api/coupons/:id/availability', async (req, res) => {
            try {
                // Warning: This route is now unprotected. Any client can change coupon availability.
                const id = req.params.id;
                const { available } = req.body; // Expecting boolean true/false

                if (typeof available !== 'boolean') {
                    return res.status(400).send({ message: 'Invalid availability status.' });
                }

                const result = await couponsCollection.updateOne(
                    { _id: new ObjectId(id) },
                    { $set: { available: available } }
                );

                if (result.modifiedCount === 0) {
                    return res.status(404).send({ message: 'Coupon not found or availability unchanged.' });
                }
                res.send({ message: 'Coupon availability updated successfully!' });
            } catch (error) {
                console.error(error);
                res.status(500).send({ message: 'Error updating coupon availability' });
            }
        });

        // --- নতুন API এন্ডপয়েন্ট: Stripe Payment Intent তৈরি করার জন্য ---
        app.post('/create-payment-intent', async (req, res) => {
            const { price } = req.body;
            // মূল্য সেন্টে রূপান্তর করুন, কারণ Stripe সেন্টে মূল্য নেয় (যেমন $10 = 1000 সেন্ট)
            const amount = parseInt(price * 100);

            if (isNaN(amount) || amount <= 0) {
                return res.status(400).send({ message: "Invalid amount provided." });
            }

            try {
                // একটি PaymentIntent তৈরি করুন
                const paymentIntent = await stripe.paymentIntents.create({
                    amount: amount,
                    currency: 'usd', // আপনার পেমেন্টের মুদ্রা (USD, BDT ইত্যাদি)
                    payment_method_types: ['card'], // আপনি এখানে আরও মেথড যোগ করতে পারেন
                });

                res.send({
                    clientSecret: paymentIntent.client_secret,
                });
            } catch (error) {
                console.error("Error creating payment intent:", error);
                res.status(500).send({ message: error.message });
            }
        });


        // 6. Payment (আপনার বিদ্যমান /api/payments রুট)
        app.post('/api/payments', async (req, res) => {
            try {
                const paymentInfo = req.body;

                // **এই লাইনটি যোগ করুন**
                console.log("Payment received with rent:", paymentInfo.paidRent); // 'paidRent' ব্যবহার করা ভালো, যেহেতু এটি ডিসকাউন্টের পর এর মান

                const result = await paymentsCollection.insertOne({
                    ...paymentInfo,
                    paymentDate: new Date(),
                    status: 'completed' // আসল পেমেন্ট সফল হলে 'completed' হবে
                });
                res.status(201).send({ insertedId: result.insertedId, message: 'Payment recorded successfully!' });
            } catch (error) {
                console.error(error);
                res.status(500).send({ message: 'Error recording payment' });
            }
        });


        // Get payment history for a user (Member)
        app.get('/api/payments/:email', async (req, res) => {
            try {
                // Warning: This route is now unprotected. Any client can fetch any user's payment history.
                const email = req.params.email;
                const payments = await paymentsCollection.find({ memberEmail: email }).sort({ paymentDate: -1 }).toArray();
                res.send(payments);
            } catch (error) {
                console.error(error);
                res.status(500).send({ message: 'Error fetching payment history' });
            }
        });


        // Challenge Task: Admin Profile Stats
        app.get('/api/admin-stats', async (req, res) => {
            try {
                // Warning: This route is now unprotected. Any client can fetch admin stats.

                const totalRooms = await apartmentCollection.countDocuments();

                // Count accepted agreements for unavailable rooms (assuming 'agreements' implies unavailability if status is 'accepted')
                const acceptedAgreementsCount = await agreementsCollection.countDocuments({ status: 'checked' });
                // Note: The previous logic `role: 'member'` in `acceptedAgreementsCount` was incorrect
                // as 'agreements' collection itself doesn't have a 'role' field.
                // It's the user whose role changes. Here we count checked agreements.

                const availableRooms = totalRooms - acceptedAgreementsCount;

                const percentageAvailable = totalRooms > 0 ? (availableRooms / totalRooms) * 100 : 0;
                const percentageUnavailable = totalRooms > 0 ? (acceptedAgreementsCount / totalRooms) * 100 : 0;

                const totalUsers = await usersCollection.countDocuments({ role: 'user' });
                const totalMembers = await usersCollection.countDocuments({ role: 'member' });
                const totalAdmins = await usersCollection.countDocuments({ role: 'admin' }); // Add admin count for completeness

                res.send({
                    totalRooms,
                    availableRooms,
                    percentageAvailable: percentageAvailable.toFixed(2),
                    percentageUnavailable: percentageUnavailable.toFixed(2),
                    totalUsers,
                    totalMembers,
                    totalAdmins // Send admin count
                });
            } catch (error) {
                console.error(error);
                res.status(500).send({ message: 'Error fetching admin statistics' });
            }
        });

        // Sample Route
        app.get('/', (req, res) => {
            res.send('StayNest Server is running!');
        });


    } catch (err) {
        console.error("Failed to connect to MongoDB or initialize collections:", err);
        process.exit(1); // Exit process if database connection fails
    }
}

// Call run function to connect to DB and start server
run().then(() => {
    // Start server only after successful database connection and API endpoint setup
    app.listen(port, () => {
        console.log(`Server is running on port ${port}`);
    });
}).catch(console.dir); // Catch any errors from the run() function