const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      index: true,
    },
    id: {
      type: String,
      required: true,
      unique: true,
    },
    status: {
      type: String,
      default: 'In Progress',
    },
    total: {
      type: Number,
      required: true,
      default: 0,
    },
    items: [
      {
        id: String,
        name: String,
        price: Number,
        quantity: Number,
        image: String,
      },
    ],
    address: {
      type: String,
      default: '',
    },
    note: {
      type: String,
      default: '',
    },
    ownerMessage: {
      type: String,
      default: '',
    },
    ownerWhatsappLink: {
      type: String,
      default: '',
    },
    customerName: {
      type: String,
      default: '',
    },
    customerEmail: {
      type: String,
      default: '',
    },
    phone: {
      type: String,
      default: '',
    },
    date: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Order', orderSchema);
