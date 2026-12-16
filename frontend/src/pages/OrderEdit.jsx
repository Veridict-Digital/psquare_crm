import { useState, useEffect, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from '../api/axios';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Search,
  Plus,
  Trash2,
  CheckCircle,
  CreditCard,
  User,
  Package,
  DollarSign,
  ShoppingCart,
  Calendar,
  IndianRupee,
  X,
  Minus,
  Plus as PlusIcon,
  MapPin,
  Filter,
  BarChart3,
  TrendingUp,
  Eye,
  CheckSquare,
  Square,
  ChevronDown,
  ChevronUp,
  Star,
  AlertCircle,
} from "lucide-react";

const OrderEdit = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Format currency helper
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(parseFloat(amount) || 0);
  };

  const customerDropdownRef = useRef(null);

  const { data: order, isLoading, error } = useQuery({
    queryKey: ['order', id],
    queryFn: async () => {
      const response = await axios.get(`/api/orders/${id}/`);
      return response.data;
    },
  });

  // Fetch customers for dropdown
  const { data: customers } = useQuery({
    queryKey: ["customers"],
    queryFn: () => axios.get("/api/customers/").then((res) => res.data),
  });

  const capitalizeWords = (str) => {
    if (!str) return '';
    return str
      .split(' ')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const [formData, setFormData] = useState({
    customer: '',
    agent: '',
    total_amount: 0,
    paid_amount: 0,
    status: 'Placed',
    payment_status: 'Credit',
    followup_date: '',
    partial_amount: 0,
    delivery_address: '',
    delivery_option: 'primary',
    delivery_house_flat_no: '',
    delivery_wing_lane: '',
    delivery_society_colony: '',
    delivery_landmark: '',
    delivery_area: '',
    delivery_pincode: '',
    delivery_state: '',
    delivery_district: '',
    delivery_tahsil: '',
    delivery_city: '',
    order_date: '',
    created_at: '',
  });

  const [customerSearch, setCustomerSearch] = useState('');
  const [customerDropdownOpen, setCustomerDropdownOpen] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  // Filtered customers based on search
  const filteredCustomers =
    (customers?.results || customers || []).filter(
      (customer) =>
        customer.name?.toLowerCase().includes(customerSearch.toLowerCase()) ||
        customer.phone?.includes(customerSearch),
    ) || [];

  const [initialOrderState, setInitialOrderState] = useState({ status: null, payment_status: null });

  useEffect(() => {
    if (order) {
      setFormData({
        customer: order.customer || '',
        agent: order.agent || '',
        total_amount: order.total_amount || 0,
        paid_amount: order.paid_amount || 0,
        status: order.status || 'Placed',
        payment_status: order.payment_status || 'Credit',
        followup_date: order.followup_date || '',
        partial_amount: (order.payment_status === 'Partial' ? order.paid_amount : 0) || 0,
        delivery_address: order.delivery_address || '',
        delivery_option: order.delivery_option === 'custom' ? 'custom' : 'primary',
        delivery_house_flat_no: order.delivery_house_flat_no || '',
        delivery_wing_lane: order.delivery_wing_lane || '',
        delivery_society_colony: order.delivery_society_colony || '',
        delivery_landmark: order.delivery_landmark || '',
        delivery_area: order.delivery_area || '',
        delivery_pincode: order.delivery_pincode || '',
        delivery_state: order.delivery_state || '',
        delivery_district: order.delivery_district || '',
        delivery_tahsil: order.delivery_tahsil || '',
        delivery_city: order.delivery_city || '',
        order_date: order.order_date || '',
        created_at: order.created_at ? order.created_at.split('T')[0] : '',
      });
      setInitialOrderState({
        status: order.status,
        payment_status: order.payment_status,
      });
    }
  }, [order]);

  // Auto-assign agent based on customer selection
  useEffect(() => {
    if (formData.customer && customers) {
      const selectedCustomer = customers?.results?.find(
        (c) => c.id.toString() === formData.customer.toString(),
      );
      if (selectedCustomer && selectedCustomer.agent) {
        setFormData((prev) => ({ ...prev, agent: selectedCustomer.agent }));
      } else {
        // Clear agent - backend will auto-assign to admin
        setFormData((prev) => ({ ...prev, agent: '' }));
      }
    }
  }, [formData.customer, customers]);

  // Click outside handler for dropdowns
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        customerDropdownRef.current &&
        !customerDropdownRef.current.contains(event.target)
      ) {
        setCustomerDropdownOpen(false);
        setCustomerSearch('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const mutation = useMutation({
    mutationFn: async ({ orderData, customerAddressUpdate }) => {
      const response = await axios.put(`/api/orders/${id}/`, orderData);
      if (customerAddressUpdate && orderData.customer) {
        await axios.patch(`/api/customers/${orderData.customer}/`, customerAddressUpdate);
      }
      return response.data;
    },
    onSuccess: (data) => {
      setShowSuccessModal(true);
      if (data) {
        setInitialOrderState({
          status: data.status,
          payment_status: data.payment_status,
        });
      }
      queryClient.invalidateQueries(['order', id]);
      queryClient.invalidateQueries(['orders']);
      queryClient.invalidateQueries(['customers']);
      if (formData.customer) {
        queryClient.invalidateQueries(['customer-details', String(formData.customer)]);
      }
    },
    onError: (error) => {
      if (error.response && error.response.data) {
        const errorData = error.response.data;
        if (typeof errorData === 'object' && errorData.detail) {
          alert(`Error: ${errorData.detail}`);
        } else if (Array.isArray(errorData) && errorData.length > 0) {
          alert(`Error: ${errorData[0]}`);
        } else {
          alert('An error occurred while updating the order. Please try again.');
        }
      } else {
        alert('An error occurred while updating the order. Please try again.');
      }
    },
  });

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    const isCapitalizedAddressField =
      name === 'delivery_address' ||
      [
        'delivery_house_flat_no',
        'delivery_wing_lane',
        'delivery_society_colony',
        'delivery_landmark',
        'delivery_area',
        'delivery_state',
        'delivery_district',
        'delivery_tahsil',
        'delivery_city',
      ].includes(name);

    const nextValue = isCapitalizedAddressField ? capitalizeWords(value) : value;
    setFormData((prev) => ({ ...prev, [name]: nextValue }));

    // Set followup date if payment status is credit
    if (name === 'payment_status' && value === 'Credit') {
      const today = new Date();
      const followupDate = new Date(today.setDate(today.getDate() + 30))
        .toISOString()
        .split('T')[0];
      setFormData((prev) => ({
        ...prev,
        followup_date: followupDate,
        partial_amount: 0,
      }));
    } else if (name === 'payment_status' && (value === 'Paid' || value === 'Advance Payment Received')) {
      setFormData((prev) => ({
        ...prev,
        followup_date: '',
        partial_amount: 0,
      }));
    } else if (name === 'payment_status' && value === 'Partial') {
      setFormData((prev) => ({ ...prev, followup_date: '' }));
    }

    // Handle delivery option change
    if (name === 'delivery_option') {
      if (value === 'primary' && formData.customer) {
        const customer = (customers?.results || customers || []).find(
          (c) => c.id.toString() === formData.customer.toString(),
        );
        if (customer) {
          const fullAddress = [
            customer.house_flat_no,
            customer.wing_lane,
            customer.society_colony,
            customer.landmark,
            customer.area,
            customer.city,
            customer.district,
            customer.state,
            customer.pincode,
          ]
            .filter(Boolean)
            .join(', ');
          setFormData((prev) => ({
            ...prev,
            delivery_address: fullAddress,
            delivery_house_flat_no: customer.house_flat_no || '',
            delivery_wing_lane: customer.wing_lane || '',
            delivery_society_colony: customer.society_colony || '',
            delivery_landmark: customer.landmark || '',
            delivery_area: customer.area || '',
            delivery_pincode: customer.pincode || '',
            delivery_state: customer.state || '',
            delivery_district: customer.district || '',
            delivery_tahsil: customer.tahsil || '',
            delivery_city: customer.city || '',
          }));
        }
      } else if (value === 'custom') {
        setFormData((prev) => ({
          ...prev,
          delivery_address: '',
          delivery_house_flat_no: '',
          delivery_wing_lane: '',
          delivery_society_colony: '',
          delivery_landmark: '',
          delivery_area: '',
          delivery_pincode: '',
          delivery_state: '',
          delivery_district: '',
          delivery_tahsil: '',
          delivery_city: '',
        }));
      }
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData.customer) {
      alert('Please select a customer to update the order.');
      return;
    }

    const customStructuredParts = [
      formData.delivery_house_flat_no,
      formData.delivery_wing_lane,
      formData.delivery_society_colony,
      formData.delivery_landmark,
      formData.delivery_area,
      formData.delivery_city,
      formData.delivery_district,
      formData.delivery_state,
      formData.delivery_pincode,
    ].filter(Boolean);

    const resolvedDeliveryAddress =
      formData.delivery_option === 'custom' && customStructuredParts.length > 0
        ? customStructuredParts.join(', ')
        : capitalizeWords(formData.delivery_address);

    const orderData = {
      customer: formData.customer,
      agent: formData.agent || undefined,
      status: formData.status,
      payment_status: formData.payment_status,
      ...(formData.followup_date && { followup_date: formData.followup_date }),
      delivery_option: formData.delivery_option || 'primary',
      delivery_address: resolvedDeliveryAddress,
      delivery_house_flat_no: formData.delivery_house_flat_no || null,
      delivery_wing_lane: formData.delivery_wing_lane || null,
      delivery_society_colony: formData.delivery_society_colony || null,
      delivery_landmark: formData.delivery_landmark || null,
      delivery_area: formData.delivery_area || null,
      delivery_pincode: formData.delivery_pincode || null,
      delivery_state: formData.delivery_state || null,
      delivery_district: formData.delivery_district || null,
      delivery_tahsil: formData.delivery_tahsil || null,
      delivery_city: formData.delivery_city || null,
      total_amount: parseFloat(formData.total_amount),
      paid_amount:
        formData.payment_status === 'Paid' || formData.payment_status === 'Advance Payment Received'
          ? parseFloat(formData.total_amount)
          : formData.payment_status === 'Partial'
            ? parseFloat(formData.partial_amount)
            : 0,
      order_date: formData.order_date,
      created_at: formData.created_at,
    };

    const customerAddressUpdate =
      formData.delivery_option === 'custom'
        ? {
            house_flat_no: formData.delivery_house_flat_no || null,
            wing_lane: formData.delivery_wing_lane || null,
            society_colony: formData.delivery_society_colony || null,
            landmark: formData.delivery_landmark || null,
            area: formData.delivery_area || null,
            pincode: formData.delivery_pincode || null,
            state: formData.delivery_state || null,
            district: formData.delivery_district || null,
            tahsil: formData.delivery_tahsil || null,
            city: formData.delivery_city || null,
          }
        : null;

    mutation.mutate({ orderData, customerAddressUpdate });
  };

  if (isLoading) return (
    <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500"></div>
    </div>
  );

  if (error) return (
    <div className="text-red-500 text-center">
      Error loading order: {error.message}
    </div>
  );

  return (
    <form
      onSubmit={handleSubmit}
      className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50"
    >
      <div className="container mx-auto px-4 max-w-full">
        {/* Order Details Section */}
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-white/20 p-6 hover:shadow-2xl transition-all duration-300 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-7 gap-2">
                        {/* Order Date Field */}
                        
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                <User className="w-4 h-4 mr-2 text-blue-500" />
                Customer
              </label>
              <div className="relative" ref={customerDropdownRef}>
                <button
                  type="button"
                  onClick={() => setCustomerDropdownOpen(!customerDropdownOpen)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-white hover:bg-gray-50 text-left flex items-center justify-between"
                >
                  <span
                    className={
                      formData.customer ? 'text-gray-900' : 'text-gray-500'
                    }
                  >
                    {formData.customer
                      ? customers?.results?.find(
                          (c) => c.id.toString() === formData.customer.toString(),
                        )?.name
                      : 'Select Customer'}
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 text-gray-400 transition-transform ${
                      customerDropdownOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {customerDropdownOpen && (
                  <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-xl shadow-lg max-h-60 overflow-auto">
                    <div className="p-2 border-b border-gray-200">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                          type="text"
                          placeholder="Search customers..."
                          value={customerSearch}
                          onChange={(e) => setCustomerSearch(e.target.value)}
                          className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          onClick={(e) => e.stopPropagation()}
                        />
                      </div>
                    </div>
                    <div className="py-1">
                      {filteredCustomers.length > 0 ? (
                        filteredCustomers.map((customer) => (
                          <button
                            key={customer.id}
                            type="button"
                            onClick={() => {
                              setFormData((prev) => ({
                                ...prev,
                                customer: customer.id,
                              }));
                              setCustomerDropdownOpen(false);
                              setCustomerSearch('');
                            }}
                            className="w-full px-4 py-2 text-left hover:bg-gray-100 focus:bg-gray-100 focus:outline-none"
                          >
                            {customer.name} - {customer.phone}
                          </button>
                        ))
                      ) : (
                        <div className="px-4 py-2 text-gray-500">
                          No customers found
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                <User className="w-4 h-4 mr-2 text-purple-500" />
                Agent
              </label>
              <input
                type="text"
                value={
                  customers?.results?.find(
                    (c) => c.id.toString() === formData.customer?.toString(),
                  )?.agent_name || ''
                }
                className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-gray-50 transition-all duration-200"
                readOnly
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                <MapPin className="w-4 h-4 mr-2 text-green-500" />
                Address
              </label>
              <input
                type="text"
                value={
                  formData.customer
                    ? (() => {
                        const customer = customers?.results?.find(
                          (c) =>
                            c.id.toString() === formData.customer.toString(),
                        );
                        return customer
                          ? [
                              customer.house_flat_no,
                              customer.wing_lane,
                              customer.society_colony,
                              customer.area,
                              customer.city,
                              customer.district,
                              customer.state,
                              customer.pincode,
                            ]
                              .filter(Boolean)
                              .join(', ')
                          : '';
                      })()
                    : ''
                }
                className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-gray-50 transition-all duration-200"
                readOnly
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                <CheckCircle className="w-4 h-4 mr-2 text-green-500" />
                Status
              </label>
              {(() => {
                const ORDER_STATUS_RANK = { ordered: 1, Placed: 1, Pending: 1, Preparing: 2, Processing: 2, Dispatched: 3, Delivered: 4, Cancelled: 4 };
                const originalStatus = initialOrderState.status || order?.status || 'Placed';
                const originalRank = ORDER_STATUS_RANK[originalStatus] || 1;
                const isFinalStatus = originalStatus === 'Delivered' || originalStatus === 'Cancelled';

                return (
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleFormChange}
                    disabled={isFinalStatus}
                    className={`w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-white hover:bg-gray-50 ${isFinalStatus ? 'opacity-60 cursor-not-allowed bg-gray-100' : ''}`}
                  >
                    <option value="Placed" disabled={originalRank > 1}>Placed {originalRank > 1 ? '(Not allowed)' : ''}</option>
                    <option value="Preparing" disabled={originalRank > 2}>Preparing {originalRank > 2 ? '(Not allowed)' : ''}</option>
                    <option value="Dispatched" disabled={originalRank > 3}>Dispatched {originalRank > 3 ? '(Not allowed)' : ''}</option>
                    <option value="Delivered" disabled={originalRank > 4}>Delivered</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                );
              })()}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                <CreditCard className="w-4 h-4 mr-2 text-indigo-500" />
                Payment Status
              </label>
              {(() => {
                const PAYMENT_STATUS_RANK = { 'No Status': 0, Credit: 1, COD: 1, Advance: 2, Partial: 3, Paid: 4, 'Advance Payment Received': 4 };
                const originalPaymentStatus = initialOrderState.payment_status || order?.payment_status || 'No Status';
                const originalPayRank = PAYMENT_STATUS_RANK[originalPaymentStatus] ?? 0;
                const isOriginalPaid = originalPaymentStatus === 'Paid' || originalPaymentStatus === 'Advance Payment Received';
                const isAdvPayRec = originalPaymentStatus === 'Advance Payment Received' || formData.payment_status === 'Advance Payment Received';

                return (
                  <select
                    name="payment_status"
                    value={formData.payment_status}
                    onChange={handleFormChange}
                    disabled={isOriginalPaid}
                    className={`w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-white hover:bg-gray-50 ${isOriginalPaid ? 'opacity-60 cursor-not-allowed bg-gray-100' : ''}`}
                  >
                    <option value="No Status" disabled={originalPayRank > 0}>No Status {originalPayRank > 0 ? '(Not allowed)' : ''}</option>
                    <option value="Credit" disabled={originalPayRank > 1}>Credit {originalPayRank > 1 ? '(Not allowed)' : ''}</option>
                    <option value="COD" disabled={originalPayRank > 1}>COD {originalPayRank > 1 ? '(Not allowed)' : ''}</option>
                    <option value="Advance" disabled={originalPayRank > 2}>Advance {originalPayRank > 2 ? '(Not allowed)' : ''}</option>
                    <option value="Advance Payment Received" disabled={originalPayRank > 4}>Advance Payment Received</option>
                    {!isAdvPayRec && (
                      <>
                        <option value="Partial" disabled={originalPayRank > 3}>Partial {originalPayRank > 3 ? '(Not allowed)' : ''}</option>
                        <option value="Paid" disabled={originalPayRank > 4}>Paid</option>
                      </>
                    )}
                  </select>
                );
              })()}
            </div>

            {/* Delivery Address Options */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                <MapPin className="w-4 h-4 mr-2 text-red-500" />
                Delivery Address Option
              </label>
              <select
                name="delivery_option"
                value={formData.delivery_option}
                onChange={handleFormChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-white hover:bg-gray-50"
              >
                <option value="primary">Use Primary Address</option>
                <option value="custom">Enter Custom Address</option>
              </select>
            </div>

            {/* Delivery Address Field */}
            <div>
              <label className="block text-sm font-medium text-gray-700 flex items-center mt-1.5">
                <MapPin className="w-4 h-4 mr-2 text-red-500" />
                Delivery Address
              </label>
              <textarea
                name="delivery_address"
                value={formData.delivery_address}
                onChange={handleFormChange}
                placeholder={
                  formData.delivery_option === 'custom'
                    ? 'Enter delivery address'
                    : 'Primary address will be used'
                }
                rows="1"
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-white hover:bg-gray-50"
                readOnly={formData.delivery_option === 'primary'}
              />
            </div>
          </div>

          {/* Structured Custom Delivery Address Fields (Syncs to Customer Details) */}
          {formData.delivery_option === 'custom' && (
            <div className="mt-4 p-4 bg-blue-50/50 border border-blue-200 rounded-xl">
              <div className="text-xs font-semibold text-blue-700 uppercase tracking-wider mb-3">
                Custom Delivery Address Details (Auto-capitalizes & updates Customer Address)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">House / Flat No</label>
                  <input
                    type="text"
                    name="delivery_house_flat_no"
                    value={formData.delivery_house_flat_no}
                    onChange={handleFormChange}
                    placeholder="House / Flat No"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Wing / Lane</label>
                  <input
                    type="text"
                    name="delivery_wing_lane"
                    value={formData.delivery_wing_lane}
                    onChange={handleFormChange}
                    placeholder="Wing / Lane"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Society / Colony</label>
                  <input
                    type="text"
                    name="delivery_society_colony"
                    value={formData.delivery_society_colony}
                    onChange={handleFormChange}
                    placeholder="Society / Colony"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Landmark</label>
                  <input
                    type="text"
                    name="delivery_landmark"
                    value={formData.delivery_landmark}
                    onChange={handleFormChange}
                    placeholder="Landmark"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Area</label>
                  <input
                    type="text"
                    name="delivery_area"
                    value={formData.delivery_area}
                    onChange={handleFormChange}
                    placeholder="Area"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">City</label>
                  <input
                    type="text"
                    name="delivery_city"
                    value={formData.delivery_city}
                    onChange={handleFormChange}
                    placeholder="City"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Tahsil</label>
                  <input
                    type="text"
                    name="delivery_tahsil"
                    value={formData.delivery_tahsil}
                    onChange={handleFormChange}
                    placeholder="Tahsil"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">District</label>
                  <input
                    type="text"
                    name="delivery_district"
                    value={formData.delivery_district}
                    onChange={handleFormChange}
                    placeholder="District"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">State</label>
                  <input
                    type="text"
                    name="delivery_state"
                    value={formData.delivery_state}
                    onChange={handleFormChange}
                    placeholder="State"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Pincode</label>
                  <input
                    type="text"
                    name="delivery_pincode"
                    value={formData.delivery_pincode}
                    onChange={handleFormChange}
                    placeholder="Pincode"
                    maxLength="6"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Conditional Fields */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
            <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                            <Calendar className="w-4 h-4 mr-2 text-blue-500" />
                            Order Date
                          </label>
                          <input
                            type="date"
                            name="order_date"
                            value={formData.order_date}
                            onChange={handleFormChange}
                            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-white hover:bg-gray-50"
                            required
                          />
                        </div>
            {formData.payment_status === 'Credit' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                  <Calendar className="w-4 h-4 mr-2 text-orange-500" />
                  Follow-up Date
                </label>
                <input
                  type="date"
                  name="followup_date"
                  value={formData.followup_date}
                  onChange={handleFormChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-white hover:bg-gray-50"
                />
              </div>
            )}

            {formData.payment_status === 'Partial' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                  <IndianRupee className="w-4 h-4 mr-2 text-yellow-500" />
                  Partial Payment Amount
                </label>
                <input
                  type="number"
                  name="partial_amount"
                  value={formData.partial_amount}
                  onChange={handleFormChange}
                  min="0"
                  step="0.01"
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-white hover:bg-gray-50"
                  required
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                <IndianRupee className="w-4 h-4 mr-2 text-green-500" />
                Total Amount
              </label>
              <input
                type="number"
                name="total_amount"
                value={formData.total_amount}
                onChange={handleFormChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-white hover:bg-gray-50"
                step="0.01"
                required
              />
            </div>
          </div>
        </div>

        {/* Order Items Display (Read-only) */}
        {order?.items && order.items.length > 0 && (
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-white/20 p-6 hover:shadow-2xl transition-all duration-300 mb-6">
            <div className="flex items-center space-x-3 mb-4">
              <Package className="w-6 h-6 text-purple-600" />
              <h2 className="text-xl font-bold text-gray-900">Order Items</h2>
              <span className="text-sm text-gray-500">(Read-only - items cannot be modified)</span>
            </div>
            {/* Excel-like Table Structure copied from OrderDetail.jsx */}
            <table className="w-full border-collapse border-t border-gray-300">
              <thead>
                <tr className="bg-gray-100 border-b border-gray-300">
                  <th className="px-4 py-2 border border-gray-300 text-left text-sm font-semibold text-gray-700">Combo Offer</th>
                  <th className="px-4 py-2 border border-gray-300 text-left text-sm font-semibold text-gray-700" colSpan="4">Paid Items</th>
                  <th className="px-4 py-2 border border-gray-300 text-left text-sm font-semibold text-gray-700" colSpan="3">Free Items</th>
                  <th className="px-4 py-2 border border-gray-300 text-left text-sm font-semibold text-gray-700" colSpan="2">Gifts</th>
                </tr>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="border border-gray-300 px-4 py-1 text-xs font-medium text-gray-600"></th>
                  <th className="border border-gray-300 px-4 py-1 text-xs font-medium text-gray-600">Product</th>
                  <th className="border border-gray-300 px-4 py-1 text-xs font-medium text-gray-600">Qty</th>
                  <th className="border border-gray-300 px-4 py-1 text-xs font-medium text-gray-600">Original Price</th>
                  <th className="border border-gray-300 px-4 py-1 text-xs font-medium text-gray-600">Offer Price</th>
                  <th className="border border-gray-300 px-4 py-1 text-xs font-medium text-gray-600">Product</th>
                  <th className="border border-gray-300 px-4 py-1 text-xs font-medium text-gray-600">Qty</th>
                  <th className="border border-gray-300 px-4 py-1 text-xs font-medium text-gray-600">Original Price</th>
                  <th className="border border-gray-300 px-4 py-1 text-xs font-medium text-gray-600">Product</th>
                  <th className="border border-gray-300 px-4 py-1 text-xs font-medium text-gray-600">Original Price</th>
                </tr>
              </thead>
              <tbody>
                {/* Combo offers logic (if any) */}
                {/* Fallback: show order items as in OrderDetail.jsx */}
                {order.items && order.items.length > 0 ? (
                  order.items.map((item, idx) => {
                    // Determine item type
                    let itemType = 'Paid';
                    if (item.is_free) itemType = 'Free';
                    if (item.is_gift) itemType = 'Gift';
                    // Lookup original price from products array
                    let originalPrice = 0;
                    // Fetch products for original price lookup
                    // Use same query as OrderDetail.jsx
                    // ...existing code...
                    // For now, fallback to item.unit_price if products not available
                    // You may want to add products query here for full parity
                    return (
                      <tr key={idx} className="hover:bg-gray-50">
                        <td className="border border-gray-300 px-4 py-3 font-medium text-gray-900">{itemType}</td>
                        <td className="border border-gray-300 px-4 py-3 text-sm">{item.product_title}</td>
                        <td className="border border-gray-300 px-4 py-3 text-sm text-center">{item.quantity}</td>
                        <td className="border border-gray-300 px-4 py-3 text-sm text-right">{originalPrice ? formatCurrency(originalPrice) : formatCurrency(item.unit_price)}</td>
                        <td className="border border-gray-300 px-4 py-3 text-sm text-right text-green-600 font-medium">{formatCurrency(item.total_price)}</td>
                        {/* Free Items */}
                        <td className="border border-gray-300 px-4 py-3 text-sm">{item.is_free ? item.product_title : '-'}</td>
                        <td className="border border-gray-300 px-4 py-3 text-sm text-center">{item.is_free ? item.quantity : '-'}</td>
                        <td className="border border-gray-300 px-4 py-3 text-sm text-right">{item.is_free ? (originalPrice ? formatCurrency(originalPrice) : formatCurrency(item.unit_price)) : '-'}</td>
                        <td className="border border-gray-300 px-4 py-3 text-sm">{item.is_gift ? item.product_title : '-'}</td>
                        <td className="border border-gray-300 px-4 py-3 text-sm text-right">{item.is_gift ? formatCurrency(item.total_price) : '-'}</td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="11" className="border border-gray-300 px-4 py-8 text-center text-gray-500">
                      No items found for this order
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Order Summary */}
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-white/20 p-6 hover:shadow-2xl transition-all duration-300">
          <div className="flex items-center space-x-3 mb-4">
            <DollarSign className="w-6 h-6 text-green-600" />
            <h2 className="text-2xl font-bold text-gray-900">Order Summary</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-xl p-4 hover:shadow-lg transition-all duration-300">
              <div className="text-sm font-medium text-blue-600 flex items-center">
                <IndianRupee className="w-4 h-4 mr-1" />
                Total Amount
              </div>
              <div className="text-2xl font-bold text-blue-900">
                ₹{parseFloat(formData.total_amount).toFixed(2)}
              </div>
            </div>
            <div className="bg-gradient-to-br from-green-50 to-green-100 border border-green-200 rounded-xl p-4 hover:shadow-lg transition-all duration-300">
              <div className="text-sm font-medium text-green-600 flex items-center">
                <IndianRupee className="w-4 h-4 mr-1" />
                Paid Amount
              </div>
              <div className="text-2xl font-bold text-green-900">
                ₹{(
                  formData.payment_status === 'Paid' || formData.payment_status === 'Advance Payment Received'
                    ? parseFloat(formData.total_amount)
                    : formData.payment_status === 'Partial'
                      ? parseFloat(formData.partial_amount)
                      : 0
                ).toFixed(2)}
              </div>
            </div>
            <div className="bg-gradient-to-br from-red-50 to-red-100 border border-red-200 rounded-xl p-4 hover:shadow-lg transition-all duration-300">
              <div className="text-sm font-medium text-red-600 flex items-center">
                <IndianRupee className="w-4 h-4 mr-1" />
                Pending Amount
              </div>
              <div className="text-2xl font-bold text-red-900">
                ₹{(
                  parseFloat(formData.total_amount) - (
                    formData.payment_status === 'Paid' || formData.payment_status === 'Advance Payment Received'
                      ? parseFloat(formData.total_amount)
                      : formData.payment_status === 'Partial'
                        ? parseFloat(formData.partial_amount)
                        : 0
                  )
                ).toFixed(2)}
              </div>
            </div>
          </div>

          <div className="flex justify-center">
            <button
              type="submit"
              className="bg-gradient-to-r from-green-600 to-emerald-600 text-white px-8 py-4 rounded-xl hover:from-green-700 hover:to-emerald-700 transition-all duration-300 font-semibold shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 flex items-center space-x-2"
              disabled={mutation.isLoading}
            >
              <CheckCircle className="w-5 h-5" />
              <span>{mutation.isLoading ? 'Updating Order...' : 'Update Order'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Success Modal */}
      {showSuccessModal && (
        <div
          className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4"
          onClick={() => setShowSuccessModal(false)}
        >
          <div
            className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-10 relative overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative z-10 text-center">
              <div className="relative mb-8 flex justify-center">
                <div className="relative">
                  <div className="w-28 h-28 bg-gradient-to-br from-green-100 via-green-200 to-green-300 rounded-full flex items-center justify-center animate-pulse shadow-2xl border-4 border-white">
                    <CheckCircle className="w-14 h-14 text-green-600 drop-shadow-lg" />
                  </div>
                </div>
              </div>

              <h2 className="text-4xl font-bold text-gray-900 mb-3 animate-fade-in drop-shadow-sm">
                ORDER UPDATED!
              </h2>

              <div className="mb-8 animate-fade-in" style={{ animationDelay: '0.2s' }}>
                <p className="text-gray-600">Order has been successfully updated.</p>
              </div>

              <div className="flex space-x-4">
                <button
                  onClick={() => navigate('/orders')}
                  className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-4 rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all duration-300 font-semibold shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                >
                  View Orders
                </button>
                <button
                  onClick={() => setShowSuccessModal(false)}
                  className="flex-1 bg-gradient-to-r from-gray-500 to-gray-600 text-white px-6 py-4 rounded-xl hover:from-gray-600 hover:to-gray-700 transition-all duration-300 font-semibold shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                >
                  Continue Editing
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </form>
  );
};

export default OrderEdit;
