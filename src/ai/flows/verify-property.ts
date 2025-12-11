
'use server';

/**
 * @fileOverview A Genkit flow for verifying UK property information.
 * This serves as the core business logic, making it platform-independent.
 *
 * - verifyProperty - The main function to call for property verification.
 * - VerifyPropertyInput - The input type for the verification flow.
 * - VerifyPropertyOutput - The return type for the verification flow.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { initializeFirebase } from '@/firebase';
import { collection, doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';

// Input Schema
const VerifyPropertyInputSchema = z.object({
  userId: z.string().describe("The user's unique ID."),
  propertyIdentifier: z.string().describe('The property identifier, which can be a title number, postcode, or full address.'),
  identifierType: z.enum(['title', 'postcode', 'address']).describe('The type of the property identifier.'),
  checks: z.object({
    pricePaid: z.boolean().describe('Whether to include price paid history.'),
    companyOwnership: z.boolean().describe('Whether to check for company ownership details.'),
    localData: z.boolean().describe('Whether to include additional local data.'),
  }),
});
export type VerifyPropertyInput = z.infer<typeof VerifyPropertyInputSchema>;

// Output Schema
const VerifyPropertyOutputSchema = z.object({
  verificationId: z.string().describe('A unique ID for this verification transaction.'),
  timestamp: z.string().describe('The ISO 8601 timestamp of when the verification was completed.'),
  userId: z.string().describe("The ID of the user who requested the verification."),
  propertyDetails: z.object({
    titleNumber: z.string().describe('The official Land Registry title number.'),
    address: z.string().describe('The full address of the property.'),
    tenure: z.string().describe('The tenure type (e.g., Freehold, Leasehold).'),
  }),
  ownership: z.object({
    proprietors: z.array(z.string()).describe('A list of the registered proprietors (owners).'),
    ownershipType: z.string().describe('The type of ownership (e.g., Individual, Company).'),
    registrationDate: z.string().optional().describe('The date the current owner was registered.'),
  }),
  pricePaidHistory: z.array(
    z.object({
      date: z.string().describe('The date of the transaction.'),
      price: z.string().describe('The price paid in the transaction.'),
      type: z.string().optional(),
      growth: z.string().optional(),
    })
  ).optional().describe('A history of prices paid for the property.'),
  companyDetails: z.object({
    companyName: z.string(),
    companyNumber: z.string(),
    directors: z.array(z.string()),
  }).optional().describe('Details of the owning company, if applicable.'),
  alerts: z.array(
    z.object({
      level: z.enum(['info', 'warning', 'critical']),
      message: z.string(),
    })
  ).describe('Any alerts or warnings related to the property.'),
});
export type VerifyPropertyOutput = z.infer<typeof VerifyPropertyOutputSchema>;


/**
 * A wrapper function that invokes the verification flow.
 * This is the primary entry point for the frontend.
 * @param input The property details to verify.
 * @returns A promise that resolves to the verification report.
 */
export async function verifyProperty(input: VerifyPropertyInput): Promise<VerifyPropertyOutput> {
  return verifyPropertyFlow(input);
}


// This is the Genkit flow that defines the business logic.
const verifyPropertyFlow = ai.defineFlow(
  {
    name: 'verifyPropertyFlow',
    inputSchema: VerifyPropertyInputSchema,
    outputSchema: VerifyPropertyOutputSchema,
  },
  async (input) => {
    const { firestore } = initializeFirebase();
    const userDocRef = doc(firestore, 'users', input.userId);
    const userDoc = await getDoc(userDocRef);

    if (!userDoc.exists() || !userDoc.data()?.isSubscribed) {
      throw new Error('SUBSCRIPTION_REQUIRED');
    }

    const userData = userDoc.data();
    const { subscriptionExpiry } = userData;

    if (subscriptionExpiry && subscriptionExpiry.toDate() < new Date()) {
      throw new Error('SUBSCRIPTION_EXPIRED');
    }
    
    const verificationId = `VER-${Date.now()}`;
    const timestamp = new Date().toISOString();

    const isCompany = input.propertyIdentifier.toLowerCase().includes('company') || input.propertyIdentifier.toLowerCase().includes('ltd');
    const isLeasehold = input.propertyIdentifier.toLowerCase().includes('flat') || input.propertyIdentifier.toLowerCase().includes('apartment');
    const hasWarning = input.propertyIdentifier.toLowerCase().includes('warning');

    // MOCK DATA: In a real app, this would be fetched from official sources.
    const mockReport: VerifyPropertyOutput = {
      verificationId,
      timestamp,
      userId: input.userId,
      propertyDetails: {
        titleNumber: input.identifierType === 'title' ? input.propertyIdentifier.toUpperCase() : `DN${Math.floor(Math.random() * 900000) + 100000}`,
        address: input.identifierType === 'address' ? input.propertyIdentifier : '123 Example Street, London, SW1A 1AA',
        tenure: isLeasehold ? 'Leasehold' : 'Freehold',
      },
      ownership: {
        proprietors: isCompany ? ['EXAMPLE HOLDINGS LTD'] : ['John Smith'],
        ownershipType: isCompany ? 'Company' : 'Individual',
        registrationDate: '2018-03-15T00:00:00.000Z',
      },
      alerts: [
        {
          level: 'info',
          message: 'This is a demonstration report. Data is illustrative and not from live sources.',
        }
      ],
    };

    if (hasWarning) {
        mockReport.alerts.push({
            level: 'warning',
            message: 'A restriction has been identified on this title. Further investigation is recommended.'
        })
    }
    
    if (input.checks.pricePaid) {
        mockReport.pricePaidHistory = [
            { date: '2018-03-15', price: '£850,000', type: 'Transfer', growth: '+36.0%' },
            { date: '2012-08-22', price: '£625,000', type: 'Transfer', growth: '+47.1%' },
            { date: '2005-06-10', price: '£425,000', type: 'Transfer', growth: '+129.7%' },
            { date: '1998-01-03', price: '£185,000', type: 'Transfer', growth: '' },
        ];
    }
    
    if (input.checks.companyOwnership && isCompany) {
        mockReport.companyDetails = {
            companyName: 'EXAMPLE HOLDINGS LTD',
            companyNumber: '01234567',
            directors: ['Jane Doe', 'Peter Jones'],
        };
    } else if (input.checks.companyOwnership && !isCompany) {
         mockReport.alerts.push({
            level: 'info',
            message: 'Company ownership check was requested, but the registered proprietor is an individual.'
        })
    }

    // Save the report to Firestore
    if (firestore) {
        const reportRef = doc(firestore, 'users', input.userId, 'verificationReports', verificationId);
        await setDoc(reportRef, { ...mockReport, serverTimestamp: serverTimestamp() });
    }

    return mockReport;
  }
);

    