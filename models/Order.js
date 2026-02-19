const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  items: [{
    id: String,
    name: String,
    price: Number,
    image: String,
    size: String,
    quantity: Number
  }],
  total: Number,
  shippingStreet: String,
  shippingCity: String,
  shippingState: String,
  shippingZipcode: String,
  shippingCountry: String,
  status: {
    type: String,
    enum: ['pending', 'delivered'],
    default: 'pending'
  },
  orderDate: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Order', orderSchema);
