const router = require('express').Router();
const { CITIES } = require('../utils/indianCities');

router.get('/', (req, res) => res.json({ success: true, data: CITIES }));

module.exports = router;
