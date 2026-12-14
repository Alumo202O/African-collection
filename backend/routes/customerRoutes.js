const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');

router.use(protect, authorize('customer', 'vendor', 'admin'));

function normalizePhone(value) {
  const phone = String(value || '').replace(/[^\d+]/g, '').replace(/^\+/, '');
  const normalized = phone.startsWith('0') ? `254${phone.slice(1)}` : phone;
  return /^254[17]\d{8}$/.test(normalized) ? normalized : null;
}

function localPhone(value) {
  return value && value.startsWith('254') ? `0${value.slice(3)}` : value || '';
}

function serializeProfile(user) {
  return {
    id: String(user._id),
    name: user.name || '',
    email: user.email || '',
    phone: user.phone || '',
    avatar: user.avatar || '',
    mpesaPhone: localPhone(user.mpesaPhone),
    addresses: (user.addresses || []).map((address) => ({
      id: String(address._id),
      fullName: address.fullName,
      phone: localPhone(address.phone),
      addressLine: address.addressLine,
      city: address.city,
      county: address.county,
      isDefault: Boolean(address.isDefault),
    })),
  };
}

router.get('/profile', (req, res) => {
  return res.json({ profile: serializeProfile(req.user) });
});

router.patch('/profile', async (req, res) => {
  const updates = req.body || {};
  const user = req.user;

  if (updates.name !== undefined) {
    const name = String(updates.name).trim();
    if (!name || name.length > 100) {
      return res.status(400).json({ message: 'Name must be between 1 and 100 characters.' });
    }
    user.name = name;
  }

  if (updates.phone !== undefined) {
    const phone = String(updates.phone).trim();
    if (phone && !normalizePhone(phone)) {
      return res.status(400).json({ message: 'Enter a valid Kenyan mobile number.' });
    }
    user.phone = phone ? normalizePhone(phone) : '';
  }

  if (updates.mpesaPhone !== undefined) {
    const phone = String(updates.mpesaPhone).trim();
    if (phone && !normalizePhone(phone)) {
      return res.status(400).json({ message: 'Enter a valid Kenyan M-Pesa number.' });
    }
    user.mpesaPhone = phone ? normalizePhone(phone) : '';
  }

  if (updates.addresses !== undefined) {
    if (!Array.isArray(updates.addresses) || updates.addresses.length > 10) {
      return res.status(400).json({ message: 'You can save up to 10 addresses.' });
    }

    const addresses = [];
    for (const [index, input] of updates.addresses.entries()) {
      const fullName = String(input?.fullName || '').trim();
      const phone = normalizePhone(input?.phone);
      const addressLine = String(input?.addressLine || '').trim();
      const city = String(input?.city || '').trim();
      const county = String(input?.county || '').trim();
      if (!fullName || fullName.length > 100 || !phone || !addressLine || addressLine.length > 180
        || !city || city.length > 80 || !county || county.length > 80) {
        return res.status(400).json({ message: `Address ${index + 1} has missing or invalid fields.` });
      }

      const existingId = String(input.id || input._id || '');
      const existingAddress = user.addresses.id(existingId);
      addresses.push({
        ...(existingAddress ? { _id: existingAddress._id } : {}),
        fullName,
        phone,
        addressLine,
        city,
        county,
        isDefault: Boolean(input.isDefault),
      });
    }
    if (addresses.length && !addresses.some((address) => address.isDefault)) {
      addresses[0].isDefault = true;
    }
    let hasDefault = false;
    user.addresses = addresses.map((address) => {
      if (address.isDefault && !hasDefault) {
        hasDefault = true;
        return address;
      }
      return { ...address, isDefault: false };
    });
  }

  try {
    await user.save();
    return res.json({ profile: serializeProfile(user) });
  } catch (error) {
    console.error('Customer profile update failed:', error);
    return res.status(500).json({ message: 'Could not save your profile.' });
  }
});

module.exports = router;
