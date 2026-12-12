const demoDb = db.getSiblingDB('eventora_demo');
if (!process.env.EVENTORA_MONGO_APP_USER || !process.env.EVENTORA_MONGO_APP_PASSWORD) {
  throw new Error('Eventora application database credentials were not provided.');
}
demoDb.createUser({
  user: process.env.EVENTORA_MONGO_APP_USER,
  pwd: process.env.EVENTORA_MONGO_APP_PASSWORD,
  roles: [{ role: 'readWrite', db: 'eventora_demo' }]
});
