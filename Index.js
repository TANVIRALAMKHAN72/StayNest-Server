const express = require('express');
const cors = require('cors'); 
require('dotenv').config(); 
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');


const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

const app = express();
const port = process.env.PORT || 3000;

const allowedOrigins = [
  'https://staynest-a232a.web.app', 
  'https://staynest-server.vercel.app' 
  
];

app.use(cors({
  origin: function (origin, callback) {
    
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
    
      callback(new Error('Not allowed by CORS'));
    }
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  credentials: true 
}));


app.options('*', cors()); 


app.use(express.json()); 


const data = require('./apartments.json'); 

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
        paymentsCollection = db.collection("payments"); 

        
        const count = await apartmentCollection.estimatedDocumentCount();
        if (count === 0) {
            await apartmentCollection.insertMany(data);
            console.log('✅ Apartment data inserted.');
        } else {
            console.log('ℹ️ Apartment data already exists.');
        }

        
        console.log("✅ Connected to MongoDB");

        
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
                console.error("Error fetching apartments:", error); 
                res.status(500).send({ message: "Error fetching apartments" });
            }
        });

        app.get('/api/apartments/:id', async (req, res) => {
            try {
                const id = req.params.id;
                
                if (!ObjectId.isValid(id)) {
                    return res.status(400).send({ message: 'Invalid apartment ID format' });
                }
                const apartment = await apartmentCollection.findOne({ _id: new ObjectId(id) });

                if (!apartment) {
                    return res.status(404).send({ message: 'Apartment not found' });
                }
                res.send(apartment);
            } catch (error) {
                console.error("Error fetching apartment:", error);
                res.status(500).send({ message: 'Error fetching apartment' });
            }
        });

        
        app.post('/users', async (req, res) => {
            const user = req.body;
            user.role = 'user'; 

            try {
                const existingUser = await usersCollection.findOne({ email: user.email });
                if (existingUser) {
                    return res.status(409).send({ message: 'User already exists' });
                }
                const result = await usersCollection.insertOne(user);
                res.status(201).send(result);
            } catch (err) {
                console.error("Error creating user:", err);
                res.status(500).send({ message: 'Error creating user' });
            }
        });

        app.get('/users/:email', async (req, res) => {
            try {
                const email = req.params.email;
                const user = await usersCollection.findOne({ email: email });
                if (!user) {
                    return res.status(404).send({ message: 'User not found' });
                }
                res.send(user);
            } catch (err) {
                console.error("Error fetching user data:", err);
                res.status(500).send({ message: 'Error fetching user data' });
            }
        });

        app.get('/users', async (req, res) => {
            try {
                const users = await usersCollection.find().toArray();
                res.send(users);
            } catch (err) {
                console.error("Error fetching users:", err);
                res.status(500).send({ message: 'Error fetching users' });
            }
        });

        app.patch('/users/:email/role', async (req, res) => { 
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
                console.error("Error updating role:", error);
                res.status(500).send({ message: 'Error updating role' });
            }
        });

        
        app.post('/api/agreements', async (req, res) => {
            try {
                const agreement = req.body;
                agreement.status = 'pending'; 
                agreement.requestDate = new Date(); 

                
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
                console.error("Error creating agreement request:", error);
                res.status(500).send({ message: 'Error creating agreement request' });
            }
        });

        app.get('/api/agreements', async (req, res) => {
            try {
            
                const agreements = await agreementsCollection.find({ status: 'pending' }).toArray();
                res.send(agreements);
            } catch (error) {
                console.error("Error fetching agreement requests:", error);
                res.status(500).send({ message: 'Error fetching agreement requests' });
            }
        });
        
        app.patch('/api/agreements/:id', async (req, res) => {
            try {
                const id = req.params.id;
                if (!ObjectId.isValid(id)) {
                    return res.status(400).send({ message: 'Invalid agreement ID format' });
                }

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

                    
                    await agreementsCollection.updateOne(
                        { _id: new ObjectId(id) },
                        { $set: { status: 'accepted', acceptDate: new Date() } }
                    );

                    res.send({ message: 'Agreement accepted and user role updated to member!' });
                } else {
                    
                    await agreementsCollection.deleteOne({ _id: new ObjectId(id) });
                    res.send({ message: 'Agreement rejected.' });
                }
            } catch (error) {
                console.error("Error processing agreement request:", error);
                res.status(500).send({ message: 'Error processing agreement request' });
            }
        });

        
        app.post('/api/announcements', async (req, res) => {
            try {
                const announcement = req.body;
                announcement.timestamp = new Date(); 
                const result = await announcementsCollection.insertOne(announcement);
                res.status(201).send({ insertedId: result.insertedId, message: 'Announcement created successfully!' });
            } catch (error) {
                console.error("Error creating announcement:", error);
                res.status(500).send({ message: 'Error creating announcement' });
            }
        });

        app.get('/api/announcements', async (req, res) => {
            try {
            
                const announcements = await announcementsCollection.find().sort({ timestamp: -1 }).toArray(); 
                res.send(announcements);
            } catch (error) {
                console.error("Error fetching announcements:", error);
                res.status(500).send({ message: 'Error fetching announcements' });
            }
        });

        
        app.post('/api/coupons', async (req, res) => {
            try {
                const coupon = req.body;
                const result = await couponsCollection.insertOne(coupon);
                res.status(201).send({ insertedId: result.insertedId, message: 'Coupon added successfully!' });
            } catch (error) {
                console.error("Error adding coupon:", error);
                res.status(500).send({ message: 'Error adding coupon' });
            }
        });

        app.get('/api/coupons', async (req, res) => {
            try {
                const coupons = await couponsCollection.find().toArray();
                res.send(coupons);
            } catch (error) {
                console.error("Error fetching coupons:", error);
                res.status(500).send({ message: 'Error fetching coupons' });
            }
        });
        
        app.patch('/api/coupons/:id/availability', async (req, res) => {
            try {
                const id = req.params.id;
                if (!ObjectId.isValid(id)) {
                    return res.status(400).send({ message: 'Invalid coupon ID format' });
                }
                const { available } = req.body; 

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
                console.error("Error updating coupon availability:", error);
                res.status(500).send({ message: 'Error updating coupon availability' });
            }
        });

        
        app.post('/create-payment-intent', async (req, res) => {
            const { price } = req.body;
            
            const amount = parseInt(price * 100);

            if (isNaN(amount) || amount <= 0) {
                return res.status(400).send({ message: "Invalid amount provided." });
            }

            try {
                const paymentIntent = await stripe.paymentIntents.create({
                    amount: amount,
                    currency: 'usd', 
                    payment_method_types: ['card'], 
                });

                res.send({
                    clientSecret: paymentIntent.client_secret,
                });
            } catch (error) {
                console.error("Error creating payment intent:", error);
                res.status(500).send({ message: error.message });
            }
        });

        app.post('/api/payments', async (req, res) => {
            try {
                const paymentInfo = req.body;

                console.log("Payment received with rent:", paymentInfo.paidRent); 

                const result = await paymentsCollection.insertOne({
                    ...paymentInfo,
                    paymentDate: new Date(),
                    status: 'completed' 
                });
                res.status(201).send({ insertedId: result.insertedId, message: 'Payment recorded successfully!' });
            } catch (error) {
                console.error("Error recording payment:", error);
                res.status(500).send({ message: 'Error recording payment' });
            }
        });

        app.get('/api/payments/:email', async (req, res) => {
            try {
                const email = req.params.email;
                const payments = await paymentsCollection.find({ memberEmail: email }).sort({ paymentDate: -1 }).toArray();
                res.send(payments);
            } catch (error) {
                console.error("Error fetching payment history:", error);
                res.status(500).send({ message: 'Error fetching payment history' });
            }
        });

        
        app.get('/api/admin-stats', async (req, res) => {
            try {
                const totalRooms = await apartmentCollection.countDocuments();
                
                const acceptedAgreementsCount = await agreementsCollection.countDocuments({ status: 'accepted' });

                const availableRooms = totalRooms - acceptedAgreementsCount;

                const percentageAvailable = totalRooms > 0 ? (availableRooms / totalRooms) * 100 : 0;
                const percentageUnavailable = totalRooms > 0 ? (acceptedAgreementsCount / totalRooms) * 100 : 0;

                const totalUsers = await usersCollection.countDocuments({ role: 'user' });
                const totalMembers = await usersCollection.countDocuments({ role: 'member' });
                const totalAdmins = await usersCollection.countDocuments({ role: 'admin' }); 

                res.send({
                    totalRooms,
                    availableRooms,
                    percentageAvailable: percentageAvailable.toFixed(2),
                    percentageUnavailable: percentageUnavailable.toFixed(2),
                    totalUsers,
                    totalMembers,
                    totalAdmins 
                });
            } catch (error) {
                console.error("Error fetching admin statistics:", error);
                res.status(500).send({ message: 'Error fetching admin statistics' });
            }
        });

        app.get('/', (req, res) => {
            res.send('StayNest Server is running!');
        });

    } catch (err) {
        console.error("Failed to connect to MongoDB or initialize collections:", err);
        
        process.exit(1); 
    }
}

run().then(() => {
    app.listen(port, () => {
        console.log(`Server is running on port ${port}`);
    });
}).catch(console.dir); 


module.exports = app;