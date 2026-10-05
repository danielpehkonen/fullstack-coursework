import { MongoClient } from 'mongodb';

const USERNAME = process.env.USERNAME;
const PASSWORD = process.env.PASSWORD;

const client = new MongoClient(`mongodb+srv://${USERNAME}:${PASSWORD}@cluster0.vkkwwh2.mongodb.net/?appName=Cluster0`);

export async function connectToMongoDB() {
    try {
        await client.connect();
        console.log("You successfully connected to MongoDB!");
        const collection = client.db("sample_airbnb").collection("listingsAndReviews");
        const pipeline = [
            {
                '$match': {
                    'accommodates': {
                        '$gt': 4
                    },
                    'price': {
                        '$lt': 500
                    },
                    'amenities': 'Hair dryer'
                }
            }, {
                '$sort': {
                    'price': 1
                }
            }, {
                '$project': {
                    'name': 1,
                    'amenities': 1,
                    'price': 1,
                    'images': 1,
                    'description': 1
                }
            }, {
                '$limit': 20
            }
        ]

        const agg = await collection.aggregate(pipeline).toArray();
        console.log(agg)
        return client;
    } catch (err) {
        console.dir(err);
    }
}

// Call this only when your application terminates
export async function disconnectFromMongoDB() {
    await client.close();
}

connectToMongoDB();