const express = require("express");
const router = express.Router();
const WhatsAppRoute = require("./whatsapp.route");

const Routes = [

  {
    path: "/whatsapp",
    route: WhatsAppRoute,
  },
];

Routes.forEach((route) => {
  router.use(route.path, route.route);
});

module.exports = router;
