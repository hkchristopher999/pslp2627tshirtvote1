import {getSession, supplierClassRecord, saveSupplierVotes, validSupplierVotes, checkOrigin, requestBody, send, reportError} from '../lib/voting.js';

export default async function handler(req, res) {
  try {
    if (req.method !== 'GET' && req.method !== 'PUT') {
      res.setHeader('Allow', 'GET, PUT');
      return send(res, 405, {error:'不支援的請求方式'});
    }
    const classId = getSession(req);
    if (!classId) return send(res,401,{error:'登入已失效，請重新登入'});
    if (req.method === 'GET') return send(res,200,await supplierClassRecord(classId));
    checkOrigin(req);
    const {votes} = requestBody(req);
    if (!validSupplierVotes(votes)) return send(res,400,{error:'必須輸入三間供應商的票數，每項為 0 至 99,999 的整數'});
    return send(res,200,await saveSupplierVotes(classId, votes));
  } catch (error) { return reportError(res,error); }
}
