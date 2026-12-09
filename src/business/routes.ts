import {Router} from 'express';
import {
    acceptTerms,
    cancelInvitation,
    createInvitation,
    getAnalytics, getOpenInvoice,
    getPaymentStatus, listBusinessTypes,
    listInvitations,
    loginBusiness,
    signupBusiness,
    updateInvitation
} from './controller';
import {isBusinessAuthenticated} from '../common/middleware';

const router = Router();

router.get('/types', listBusinessTypes);
router.post('/signup', signupBusiness);
router.post('/login', loginBusiness);

router.post('/invitations', isBusinessAuthenticated, createInvitation);
router.get('/invitations', isBusinessAuthenticated, listInvitations);
router.get('/analytics', isBusinessAuthenticated, getAnalytics);
router.patch('/invitation/cancel', isBusinessAuthenticated, cancelInvitation);
router.get('/payment-status', isBusinessAuthenticated, getPaymentStatus);
router.get('/invoice/open', isBusinessAuthenticated, getOpenInvoice);
router.patch('/invitation', isBusinessAuthenticated, updateInvitation);
router.post('/terms/accept', isBusinessAuthenticated, acceptTerms);

export default router;
