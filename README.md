# Upload Hub

Fullstack file upload hub. Upload a file, copy the share link, send it to someone, they open the link and click Download.

## How it works

The browser uploads the file in chunks directly to S3 compatible object storage using multipart upload. The website server only creates signed URLs and saves file metadata. That means the app does not set a file size limit and large files do not pass through Vercel.

True unlimited storage does not exist. Your storage bucket quota and bill are the limit. Multipart object storage supports very large single files, far beyond normal browser uploads.

## Setup

Create a Cloudflare R2 bucket. Create an R2 API token with object read and write access for that bucket. Copy `.env.example` values into Vercel Environment Variables.

Set `S3_ENDPOINT` to `https://YOUR_ACCOUNT_ID.r2.cloudflarestorage.com`, `S3_REGION` to `auto`, `S3_BUCKET` to your bucket name, and add the access key and secret key.

Set bucket CORS using `cors.json`. Replace the example domain with your real Vercel domain. `ExposeHeaders` must include `ETag`, or multipart uploads cannot finish.

Deploy this folder to Vercel. Vercel serves `public` as the website and `api` as the backend.

Local test needs Vercel CLI: run `npm install`, create `.env.local` from `.env.example`, then run `npm run dev`.

## Notes

Anyone with the share link can download the file. There is no account system, password, expiry, virus scanning or delete button in this version. Do not use it for private files unless you add access control first.
