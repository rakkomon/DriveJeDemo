import {readStaffInTransaction} from './booking.js';
import {requireValue} from '../errors.js';
// Superseded by registration + payment-gated intake placement. No pre-payment holds.
export async function classOffer({db,actor}){if(actor?.role)await db.runTransaction(tx=>readStaffInTransaction(tx,db,actor));requireValue(false,'intakeWorkflowRequired',409);}
