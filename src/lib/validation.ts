import { z } from 'zod';

export const phoneRegex = /^(\+91[\s-]?)?[6-9]\d{9}$/;

export const testRideSchema = z.object({
  modelId: z.string().min(1, 'Select a HEROINE-EV model'),
  variant: z.string().min(1, 'Select a chassis trim'),
  experienceMode: z.enum(['studio', 'doorstep']),
  city: z.string().min(2, 'Select a city'),
  locationName: z.string().min(2, 'Select a studio or enter your address'),
  date: z.string().min(1, 'Select a date'),
  timeSlot: z.string().min(1, 'Select a time slot'),
  fullName: z.string().trim().min(2, 'Enter your full name (min 2 characters)').max(80),
  phone: z.string().trim().regex(phoneRegex, 'Enter a valid 10-digit Indian mobile number'),
  email: z.string().trim().email('Enter a valid email address'),
  licenseNumber: z.string().trim().min(6, 'Enter a valid driving licence identifier').max(24),
  consent: z.literal(true, {
    message: 'Consent is required to schedule your trial',
  }),
});

export const serviceBookingSchema = z.object({
  vehicleModel: z.string().min(1, 'Select your vehicle'),
  registrationOrVin: z.string().trim().min(4, 'Enter vehicle registration or VIN').max(24),
  serviceType: z.string().min(1, 'Select service category'),
  centreName: z.string().min(2, 'Select a service hub or doorstep van'),
  date: z.string().min(1, 'Select a preferred date'),
  timeSlot: z.string().min(1, 'Select a time slot'),
  fullName: z.string().trim().min(2, 'Enter your full name'),
  phone: z.string().trim().regex(phoneRegex, 'Enter a valid 10-digit mobile number'),
  email: z.string().trim().email('Enter a valid email address'),
  notes: z.string().max(400).optional(),
});

export const warrantyClaimSchema = z.object({
  vin: z.string().trim().min(8, 'Enter valid chassis VIN (min 8 chars)').max(24),
  category: z.string().min(1, 'Select warranty subsystem'),
  issueSummary: z.string().trim().min(12, 'Describe the observed diagnostic issue (min 12 chars)').max(600),
  odometerKm: z.coerce.number().min(0).max(300000),
  contactEmail: z.string().trim().email('Enter a valid owner email'),
});

export const roadsideSchema = z.object({
  incidentType: z.string().min(1, 'Select incident type'),
  vinOrReg: z.string().trim().min(4, 'Enter registration or VIN'),
  locationText: z.string().trim().min(4, 'Provide location landmark or GPS coordinates'),
  phone: z.string().trim().regex(phoneRegex, 'Enter a valid mobile number for dispatch callback'),
  isSafeLocation: z.boolean(),
});

export const newsletterSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
});

export const supportTicketSchema = z.object({
  topic: z.string().min(1, 'Select a support topic'),
  fullName: z.string().trim().min(2, 'Enter your full name'),
  email: z.string().trim().email('Enter a valid email'),
  message: z.string().trim().min(10, 'Provide details (min 10 characters)').max(1000),
});

export const careerApplicationSchema = z.object({
  roleId: z.string().min(1, 'Select a role'),
  fullName: z.string().trim().min(2, 'Enter your full name'),
  email: z.string().trim().email('Enter a valid email'),
  portfolioUrl: z.string().trim().url('Enter a valid URL (GitHub/LinkedIn/Portfolio)').or(z.literal('')),
  note: z.string().trim().min(15, 'Tell us about a system you engineered (min 15 chars)').max(1200),
});

export const reservationSchema = z.object({
  modelId: z.string().min(1),
  colorwayId: z.string().min(1),
  variantId: z.string().optional(),
  accessoryIds: z.array(z.string()).max(10).optional(),
  configRef: z.string().optional(),
  city: z.string().min(2, 'Select delivery city'),
  fullName: z.string().trim().min(2, 'Enter your full name'),
  email: z.string().trim().email('Enter a valid email'),
  phone: z.string().trim().regex(phoneRegex, 'Enter a valid 10-digit mobile number'),
  consent: z.literal(true, {
    message: 'Please acknowledge prototype reservation terms',
  }),
});
