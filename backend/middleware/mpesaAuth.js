const getApiBaseUrl = () =>
  (process.env.MPESA_API_BASE_URL || 'https://sandbox.safaricom.co.ke').replace(/\/+$/, '');

const generateToken = async (req, res, next) => {
  const consumerKey = process.env.MPESA_CONSUMER_KEY;
  const consumerSecret = process.env.MPESA_CONSUMER_SECRET;
  if (!consumerKey || !consumerSecret) {
    return res.status(503).json({ message: 'M-Pesa credentials are not configured on the server.' });
  }

  try {
    const auth = Buffer.from(`${consumerKey}:${consumerSecret}`).toString('base64');
    const response = await fetch(`${getApiBaseUrl()}/oauth/v1/generate?grant_type=client_credentials`, {
      headers: { Authorization: `Basic ${auth}` },
    });
    const data = await response.json();
    if (!response.ok || !data.access_token) {
      console.error('M-Pesa token request failed:', data);
      return res.status(502).json({ message: 'Could not authenticate with M-Pesa.' });
    }

    req.mpesaToken = data.access_token;
    return next();
  } catch (error) {
    console.error('M-Pesa token request failed:', error.message);
    return res.status(502).json({ message: 'Could not connect to M-Pesa.' });
  }
};

module.exports = { generateToken, getApiBaseUrl };