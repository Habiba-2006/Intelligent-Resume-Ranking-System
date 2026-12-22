--
-- PostgreSQL database dump
--

\restrict ZtcocI3IxM9RuBDvQssPiGrzcvH35kYqkY6vEpTliFhYXLQhj5wfbltbfOLTwx4

-- Dumped from database version 18.7
-- Dumped by pg_dump version 18.7

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: auth_rate_limits; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.auth_rate_limits (
    id bigint NOT NULL,
    action character varying(50) NOT NULL,
    identifier_hash character varying(64) NOT NULL,
    attempt_count integer DEFAULT 0 NOT NULL,
    window_started_at timestamp with time zone DEFAULT now() NOT NULL,
    blocked_until timestamp with time zone,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT auth_rate_limits_attempt_count_check CHECK ((attempt_count >= 0))
);


--
-- Name: auth_rate_limits_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.auth_rate_limits ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.auth_rate_limits_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: auth_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.auth_sessions (
    id uuid NOT NULL,
    recruiter_id bigint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    revoked_at timestamp with time zone,
    remember_me boolean DEFAULT false NOT NULL,
    CONSTRAINT auth_sessions_valid_expiration CHECK ((expires_at > created_at))
);


--
-- Name: candidates; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.candidates (
    id bigint NOT NULL,
    full_name character varying(200) NOT NULL,
    email character varying(255),
    phone character varying(50),
    skills jsonb DEFAULT '[]'::jsonb NOT NULL,
    experience_years numeric(5,2),
    education jsonb DEFAULT '[]'::jsonb NOT NULL,
    projects jsonb DEFAULT '[]'::jsonb NOT NULL,
    certifications jsonb DEFAULT '[]'::jsonb NOT NULL,
    additional_info jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    recruiter_id bigint,
    photo_data bytea,
    photo_mime_type character varying(30),
    photo_width integer,
    photo_height integer,
    photo_source character varying(10),
    CONSTRAINT candidates_photo_integrity_check CHECK ((((photo_data IS NULL) AND (photo_mime_type IS NULL) AND (photo_width IS NULL) AND (photo_height IS NULL) AND (photo_source IS NULL)) OR ((photo_data IS NOT NULL) AND (photo_mime_type IS NOT NULL) AND ((photo_mime_type)::text = 'image/jpeg'::text) AND (photo_width IS NOT NULL) AND ((photo_width >= 1) AND (photo_width <= 256)) AND (photo_height IS NOT NULL) AND ((photo_height >= 1) AND (photo_height <= 256)) AND (photo_source IS NOT NULL) AND ((photo_source)::text = ANY ((ARRAY['pdf'::character varying, 'docx'::character varying])::text[])) AND ((octet_length(photo_data) >= 1) AND (octet_length(photo_data) <= 262144)))))
);


--
-- Name: COLUMN candidates.photo_data; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.candidates.photo_data IS 'Normalized candidate photograph for display only.
Never used for candidate scoring or ranking.';


--
-- Name: COLUMN candidates.photo_source; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.candidates.photo_source IS 'Original document format from which the image was extracted.';


--
-- Name: candidates_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.candidates_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: candidates_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.candidates_id_seq OWNED BY public.candidates.id;


--
-- Name: email_verifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.email_verifications (
    id bigint NOT NULL,
    recruiter_id bigint NOT NULL,
    otp_hash character varying(255) NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    attempts integer DEFAULT 0 NOT NULL,
    last_sent_at timestamp with time zone DEFAULT now() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT email_verifications_attempts_check CHECK ((attempts >= 0))
);


--
-- Name: email_verifications_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.email_verifications ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.email_verifications_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: jobs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.jobs (
    id bigint NOT NULL,
    title character varying(200) NOT NULL,
    description text,
    required_skills jsonb DEFAULT '[]'::jsonb NOT NULL,
    minimum_experience numeric(5,2) DEFAULT 0 NOT NULL,
    requirements jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    recruiter_id bigint
);


--
-- Name: jobs_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.jobs_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: jobs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.jobs_id_seq OWNED BY public.jobs.id;


--
-- Name: password_resets; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.password_resets (
    id bigint NOT NULL,
    recruiter_id bigint NOT NULL,
    otp_hash character varying(255) NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    attempts integer DEFAULT 0 NOT NULL,
    last_sent_at timestamp with time zone DEFAULT now() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT password_resets_attempts_check CHECK ((attempts >= 0))
);


--
-- Name: password_resets_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.password_resets ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.password_resets_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: ranking_results; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ranking_results (
    id bigint NOT NULL,
    session_id bigint NOT NULL,
    candidate_id bigint NOT NULL,
    rank_position integer NOT NULL,
    total_score double precision NOT NULL,
    matched_skills jsonb DEFAULT '[]'::jsonb NOT NULL,
    missing_skills jsonb DEFAULT '[]'::jsonb NOT NULL,
    score_breakdown jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    ai_metadata jsonb,
    recruiter_id bigint,
    CONSTRAINT ranking_results_rank_position_check CHECK ((rank_position >= 1)),
    CONSTRAINT ranking_results_total_score_check CHECK (((total_score >= (0)::double precision) AND (total_score <= (100)::double precision)))
);


--
-- Name: ranking_results_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.ranking_results_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: ranking_results_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.ranking_results_id_seq OWNED BY public.ranking_results.id;


--
-- Name: ranking_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ranking_sessions (
    id bigint NOT NULL,
    job_id bigint NOT NULL,
    total_candidates integer DEFAULT 0 NOT NULL,
    ranking_provisional boolean DEFAULT false NOT NULL,
    ranking_consistent boolean,
    status character varying(20) DEFAULT 'completed'::character varying NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    top_k integer,
    ai_summary jsonb,
    processing_mode character varying(30),
    recruiter_id bigint,
    CONSTRAINT ranking_sessions_status_check CHECK (((status)::text = ANY ((ARRAY['processing'::character varying, 'completed'::character varying, 'failed'::character varying])::text[]))),
    CONSTRAINT ranking_sessions_top_k_check CHECK ((top_k >= 0)),
    CONSTRAINT ranking_sessions_total_candidates_check CHECK ((total_candidates >= 0))
);


--
-- Name: ranking_sessions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.ranking_sessions_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: ranking_sessions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.ranking_sessions_id_seq OWNED BY public.ranking_sessions.id;


--
-- Name: recruiters; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.recruiters (
    id bigint NOT NULL,
    full_name character varying(100) NOT NULL,
    email character varying(254) NOT NULL,
    hashed_password character varying(255),
    google_id character varying(255),
    company character varying(150),
    designation character varying(100),
    industry character varying(100),
    country character varying(100),
    is_active boolean DEFAULT true NOT NULL,
    is_verified boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT recruiters_auth_method_required CHECK (((hashed_password IS NOT NULL) OR (google_id IS NOT NULL))),
    CONSTRAINT recruiters_email_normalized CHECK (((email)::text = lower(btrim((email)::text)))),
    CONSTRAINT recruiters_name_valid CHECK ((char_length(btrim((full_name)::text)) >= 2))
);


--
-- Name: recruiters_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.recruiters ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.recruiters_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: uploaded_resumes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.uploaded_resumes (
    id bigint NOT NULL,
    candidate_id bigint NOT NULL,
    original_filename character varying(255) NOT NULL,
    file_type character varying(10) NOT NULL,
    file_size_bytes bigint,
    extraction_method character varying(50),
    extraction_status character varying(30) DEFAULT 'pending'::character varying NOT NULL,
    uploaded_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT uploaded_resumes_extraction_status_check CHECK (((extraction_status)::text = ANY ((ARRAY['pending'::character varying, 'processing'::character varying, 'completed'::character varying, 'failed'::character varying])::text[]))),
    CONSTRAINT uploaded_resumes_file_size_bytes_check CHECK ((file_size_bytes >= 0)),
    CONSTRAINT uploaded_resumes_file_type_check CHECK (((file_type)::text = ANY ((ARRAY['pdf'::character varying, 'docx'::character varying])::text[])))
);


--
-- Name: uploaded_resumes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.uploaded_resumes_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: uploaded_resumes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.uploaded_resumes_id_seq OWNED BY public.uploaded_resumes.id;


--
-- Name: candidates id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.candidates ALTER COLUMN id SET DEFAULT nextval('public.candidates_id_seq'::regclass);


--
-- Name: jobs id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.jobs ALTER COLUMN id SET DEFAULT nextval('public.jobs_id_seq'::regclass);


--
-- Name: ranking_results id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ranking_results ALTER COLUMN id SET DEFAULT nextval('public.ranking_results_id_seq'::regclass);


--
-- Name: ranking_sessions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ranking_sessions ALTER COLUMN id SET DEFAULT nextval('public.ranking_sessions_id_seq'::regclass);


--
-- Name: uploaded_resumes id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.uploaded_resumes ALTER COLUMN id SET DEFAULT nextval('public.uploaded_resumes_id_seq'::regclass);


--
-- Name: auth_rate_limits auth_rate_limits_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auth_rate_limits
    ADD CONSTRAINT auth_rate_limits_pkey PRIMARY KEY (id);


--
-- Name: auth_rate_limits auth_rate_limits_unique_identifier; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auth_rate_limits
    ADD CONSTRAINT auth_rate_limits_unique_identifier UNIQUE (action, identifier_hash);


--
-- Name: auth_sessions auth_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auth_sessions
    ADD CONSTRAINT auth_sessions_pkey PRIMARY KEY (id);


--
-- Name: candidates candidates_id_recruiter_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.candidates
    ADD CONSTRAINT candidates_id_recruiter_unique UNIQUE (id, recruiter_id);


--
-- Name: candidates candidates_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.candidates
    ADD CONSTRAINT candidates_pkey PRIMARY KEY (id);


--
-- Name: email_verifications email_verifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.email_verifications
    ADD CONSTRAINT email_verifications_pkey PRIMARY KEY (id);


--
-- Name: email_verifications email_verifications_recruiter_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.email_verifications
    ADD CONSTRAINT email_verifications_recruiter_id_key UNIQUE (recruiter_id);


--
-- Name: jobs jobs_id_recruiter_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.jobs
    ADD CONSTRAINT jobs_id_recruiter_unique UNIQUE (id, recruiter_id);


--
-- Name: jobs jobs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.jobs
    ADD CONSTRAINT jobs_pkey PRIMARY KEY (id);


--
-- Name: password_resets password_resets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.password_resets
    ADD CONSTRAINT password_resets_pkey PRIMARY KEY (id);


--
-- Name: password_resets password_resets_recruiter_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.password_resets
    ADD CONSTRAINT password_resets_recruiter_id_key UNIQUE (recruiter_id);


--
-- Name: ranking_results ranking_results_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ranking_results
    ADD CONSTRAINT ranking_results_pkey PRIMARY KEY (id);


--
-- Name: ranking_results ranking_results_session_id_candidate_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ranking_results
    ADD CONSTRAINT ranking_results_session_id_candidate_id_key UNIQUE (session_id, candidate_id);


--
-- Name: ranking_sessions ranking_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ranking_sessions
    ADD CONSTRAINT ranking_sessions_pkey PRIMARY KEY (id);


--
-- Name: recruiters recruiters_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recruiters
    ADD CONSTRAINT recruiters_email_key UNIQUE (email);


--
-- Name: recruiters recruiters_google_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recruiters
    ADD CONSTRAINT recruiters_google_id_key UNIQUE (google_id);


--
-- Name: recruiters recruiters_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recruiters
    ADD CONSTRAINT recruiters_pkey PRIMARY KEY (id);


--
-- Name: ranking_sessions sessions_id_recruiter_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ranking_sessions
    ADD CONSTRAINT sessions_id_recruiter_unique UNIQUE (id, recruiter_id);


--
-- Name: uploaded_resumes uploaded_resumes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.uploaded_resumes
    ADD CONSTRAINT uploaded_resumes_pkey PRIMARY KEY (id);


--
-- Name: idx_auth_rate_limits_updated_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_rate_limits_updated_at ON public.auth_rate_limits USING btree (updated_at);


--
-- Name: idx_auth_sessions_expiration; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_sessions_expiration ON public.auth_sessions USING btree (expires_at);


--
-- Name: idx_auth_sessions_recruiter; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auth_sessions_recruiter ON public.auth_sessions USING btree (recruiter_id);


--
-- Name: idx_candidates_recruiter_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_candidates_recruiter_id ON public.candidates USING btree (recruiter_id);


--
-- Name: idx_jobs_recruiter_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_jobs_recruiter_id ON public.jobs USING btree (recruiter_id);


--
-- Name: idx_ranking_results_recruiter_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_ranking_results_recruiter_id ON public.ranking_results USING btree (recruiter_id);


--
-- Name: idx_ranking_sessions_recruiter_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_ranking_sessions_recruiter_id ON public.ranking_sessions USING btree (recruiter_id);


--
-- Name: auth_sessions auth_sessions_recruiter_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auth_sessions
    ADD CONSTRAINT auth_sessions_recruiter_id_fkey FOREIGN KEY (recruiter_id) REFERENCES public.recruiters(id) ON DELETE CASCADE;


--
-- Name: candidates candidates_recruiter_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.candidates
    ADD CONSTRAINT candidates_recruiter_id_fkey FOREIGN KEY (recruiter_id) REFERENCES public.recruiters(id) ON DELETE RESTRICT;


--
-- Name: email_verifications email_verifications_recruiter_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.email_verifications
    ADD CONSTRAINT email_verifications_recruiter_id_fkey FOREIGN KEY (recruiter_id) REFERENCES public.recruiters(id) ON DELETE CASCADE;


--
-- Name: jobs jobs_recruiter_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.jobs
    ADD CONSTRAINT jobs_recruiter_id_fkey FOREIGN KEY (recruiter_id) REFERENCES public.recruiters(id) ON DELETE RESTRICT;


--
-- Name: password_resets password_resets_recruiter_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.password_resets
    ADD CONSTRAINT password_resets_recruiter_id_fkey FOREIGN KEY (recruiter_id) REFERENCES public.recruiters(id) ON DELETE CASCADE;


--
-- Name: ranking_results ranking_results_candidate_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ranking_results
    ADD CONSTRAINT ranking_results_candidate_id_fkey FOREIGN KEY (candidate_id) REFERENCES public.candidates(id) ON DELETE RESTRICT;


--
-- Name: ranking_results ranking_results_recruiter_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ranking_results
    ADD CONSTRAINT ranking_results_recruiter_id_fkey FOREIGN KEY (recruiter_id) REFERENCES public.recruiters(id) ON DELETE RESTRICT;


--
-- Name: ranking_results ranking_results_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ranking_results
    ADD CONSTRAINT ranking_results_session_id_fkey FOREIGN KEY (session_id) REFERENCES public.ranking_sessions(id) ON DELETE CASCADE;


--
-- Name: ranking_sessions ranking_sessions_job_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ranking_sessions
    ADD CONSTRAINT ranking_sessions_job_id_fkey FOREIGN KEY (job_id) REFERENCES public.jobs(id) ON DELETE RESTRICT;


--
-- Name: ranking_sessions ranking_sessions_recruiter_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ranking_sessions
    ADD CONSTRAINT ranking_sessions_recruiter_id_fkey FOREIGN KEY (recruiter_id) REFERENCES public.recruiters(id) ON DELETE RESTRICT;


--
-- Name: ranking_results results_candidate_owner_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ranking_results
    ADD CONSTRAINT results_candidate_owner_fkey FOREIGN KEY (candidate_id, recruiter_id) REFERENCES public.candidates(id, recruiter_id) ON DELETE RESTRICT;


--
-- Name: ranking_results results_session_owner_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ranking_results
    ADD CONSTRAINT results_session_owner_fkey FOREIGN KEY (session_id, recruiter_id) REFERENCES public.ranking_sessions(id, recruiter_id) ON DELETE CASCADE;


--
-- Name: ranking_sessions sessions_job_owner_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ranking_sessions
    ADD CONSTRAINT sessions_job_owner_fkey FOREIGN KEY (job_id, recruiter_id) REFERENCES public.jobs(id, recruiter_id) ON DELETE RESTRICT;


--
-- Name: uploaded_resumes uploaded_resumes_candidate_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.uploaded_resumes
    ADD CONSTRAINT uploaded_resumes_candidate_id_fkey FOREIGN KEY (candidate_id) REFERENCES public.candidates(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict ZtcocI3IxM9RuBDvQssPiGrzcvH35kYqkY6vEpTliFhYXLQhj5wfbltbfOLTwx4
