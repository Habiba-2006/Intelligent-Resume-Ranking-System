import hashlib, hmac, secrets
from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, Request, Response
from pydantic import BaseModel, EmailStr, Field
from backend.auth_schemas import RecruiterRegister, RecruiterLogin
from backend.database import get_connection
from backend.recruiter_repository import create_recruiter, get_recruiter_by_email
from backend.security import hash_password, verify_password, OTP_SECRET_KEY
from backend.session_service import create_auth_session, revoke_auth_session, revoke_all_auth_sessions
from backend.rate_limit_service import enforce_rate_limit
from backend.email_service import send_email, EmailServiceError
router = APIRouter(prefix='/auth')
class Email(BaseModel):
    email: EmailStr
class Code(Email):
    code: str = Field(pattern=r'^\d{6}$')
class Reset(Code):
    password: str = Field(min_length=8,max_length=128)
def digest(table, rid, code):
    return hmac.new(OTP_SECRET_KEY.encode(),f'{table}:{rid}:{code}'.encode(),hashlib.sha256).hexdigest()
def limit(action, email, request):
    enforce_rate_limit(action, str(email).lower())
    enforce_rate_limit(action, 'ip:'+ (request.client.host if request.client else 'unknown'))
def issue(r, table):
    code = f'{secrets.randbelow(1000000):06d}'
    with get_connection() as conn:
        conn.execute(f'''INSERT INTO {table}(recruiter_id,otp_hash,expires_at) VALUES (%s,%s,NOW()+interval '10 minutes') ON CONFLICT(recruiter_id) DO UPDATE SET otp_hash=excluded.otp_hash,expires_at=excluded.expires_at,attempts=0,last_sent_at=NOW()''',(r['id'],digest(table,r['id'],code)))
        try: send_email(r['email'],'ResumeRank verification code',f'Your code is {code}. It expires in 10 minutes.')
        except EmailServiceError as exc: raise HTTPException(503,'Email delivery unavailable') from exc
@router.post('/register',status_code=201)
def register(data: RecruiterRegister, request: Request):
    limit('register',data.email,request)
    with get_connection() as conn:
        r=create_recruiter(conn,data,hash_password(data.password))
        if not r: raise HTTPException(409,'Account already exists; sign in or resend verification.')
    issue(r,'email_verifications')
    return {'message':'Check your email for the verification code.'}
@router.post('/resend')
def resend(data: Email, request: Request):
    limit('resend_otp',data.email,request)
    r=get_recruiter_by_email(data.email)
    if r and not r['is_verified'] and r['is_active']: issue(r,'email_verifications')
    return {'message':'If eligible, a code was sent.'}
@router.post('/forgot')
def forgot(data: Email, request: Request):
    limit('forgot_password',data.email,request)
    r=get_recruiter_by_email(data.email)
    if r and r['is_verified'] and r['is_active']: issue(r,'password_resets')
    return {'message':'If eligible, a code was sent.'}
def consume(data,table):
    r=get_recruiter_by_email(data.email)
    if not r or not r['is_active']: raise HTTPException(400,'Invalid or expired code')
    valid=False
    with get_connection() as conn:
        row=conn.execute(f'SELECT otp_hash,expires_at,attempts FROM {table} WHERE recruiter_id=%s FOR UPDATE',(r['id'],)).fetchone()
        if row and row[1]>datetime.now(timezone.utc) and row[2]<5:
            valid=hmac.compare_digest(row[0],digest(table,r['id'],data.code))
            if valid:
                conn.execute(f'DELETE FROM {table} WHERE recruiter_id=%s',(r['id'],))
                if table=='email_verifications': conn.execute('UPDATE recruiters SET is_verified=true WHERE id=%s',(r['id'],))
                else:
                    conn.execute('UPDATE recruiters SET hashed_password=%s WHERE id=%s',(hash_password(data.password),r['id']))
                    conn.execute('UPDATE auth_sessions SET revoked_at=NOW() WHERE recruiter_id=%s AND revoked_at IS NULL',(r['id'],))
            else: conn.execute(f'UPDATE {table} SET attempts=attempts+1 WHERE recruiter_id=%s',(r['id'],))
    if not valid: raise HTTPException(400,'Invalid or expired code')
    return {'message':'Success. You can now sign in.'}
@router.post('/verify')
def verify(data: Code,request: Request):
    limit('verify_email',data.email,request); return consume(data,'email_verifications')
@router.post('/reset')
def reset(data: Reset,request: Request):
    limit('reset_password',data.email,request); return consume(data,'password_resets')
@router.post('/login')
def login(data: RecruiterLogin,request: Request,response: Response):
    limit('login',data.email,request)
    r=get_recruiter_by_email(data.email)
    if not r or not verify_password(data.password,r['hashed_password']) or not r['is_active']: raise HTTPException(401,'Invalid credentials')
    if not r['is_verified']: raise HTTPException(403,'Verify your email first')
    session=create_auth_session(r['id'],data.remember_me)
    response.set_cookie('resume_session',session['access_token'],httponly=True,samesite='strict',max_age=604800 if data.remember_me else None)
    return {'message':'Signed in'}
@router.get('/me')
def me(request: Request):
    return request.state.recruiter
@router.post('/logout')
def logout(request: Request,response: Response):
    r=request.state.recruiter; revoke_auth_session(r['session_id'],r['id']); response.delete_cookie('resume_session'); return {'message':'Signed out'}
