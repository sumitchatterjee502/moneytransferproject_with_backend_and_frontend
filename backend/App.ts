import {App, express} from './System/coreSystem'; // Importing the core Express application setup
import adminRouter from "./Routes/admin/adminRoutes";
import router from './Routes/Routes'; // Importing the router for API routing
import errorHandler from './Middleware/errorHandler'; // Importing the error handling middleware
import './App/model/associations'; // Import model associations
import cors from 'cors';
import path from 'path';
//import  logMiddleware  from './Middleware/logger';
//const DBConfig = require('./Config/DBConfig';
// const corsOptions = {
//     origin: '*',
//     methods: ['GET', 'POST', 'OPTIONS'],
//     allowedHeaders: ['Content-Type', 'Authorization'],
//     credentials: true,
// }
// Description: This file sets up the Express application and routes for the stock details API.
// App.use(express.json());
App.use(cors())
//App.use(logMiddleware);
App.use( adminRouter);
App.use(router);
App.use('/Public', express.static(path.join(__dirname, 'Public')));

// Catch-all route for undefined endpoints
App.all('/{*any}',(req, res, next) => {
    // Log the request method and URL
    res.json({
        status: '404',
        msg : 'Not Found',
        timestamp: new Date().toISOString()
    });
})

// try {
//   DBConfig.authenticate();
//   console.log('Connection has been established successfully.');
// } catch (error) {
//   console.error('Unable to connect to the database:', error);
// }

// Description: This file initializes the Express application and sets up the routes and error handling middleware.
App.use(errorHandler);

// Start the server and listen on the specified port
try{
    App.listen(process.env.PORT, () => {
        console.log(`Server is running on port ${process.env.PORT}`);
    });

}catch(err) {
    console.error('Error starting the server:', err);
}