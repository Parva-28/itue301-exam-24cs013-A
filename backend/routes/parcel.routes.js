const router = require('express').Router();
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');
const c = require('../controllers/parcel.controller');

router.get('/track/:trackingId', c.trackParcel); // public
router.post('/', authGuard, authorize('customer'), validateParcel, c.bookParcel);
router.get('/', authGuard, authorize('agent'), c.allParcels);
router.get('/my', authGuard, authorize('customer'), c.myParcels);
router.patch('/:id/cancel', authGuard, c.cancelParcel); // owner check is in the controller
router.patch('/:id/status', authGuard, authorize('agent'), c.updateStatus);

module.exports = router;
