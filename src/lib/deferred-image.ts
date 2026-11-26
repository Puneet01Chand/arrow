import { isImageKitUrl } from './image-hosts';
/** Selection has no network side effects. A successful upload is cached across record-save retries. */
export class DeferredImage {
  file: File | null = null;
  preview = '';
  uploadedUrl = '';
  select(file: File) {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || !file.size || file.size > 4 * 1024 * 1024) throw new Error('Choose a JPG, PNG, or WebP image up to 4 MB.');
    this.clear(); this.file = file; this.preview = URL.createObjectURL(file);
  }
  clear() {
    if (this.preview) URL.revokeObjectURL(this.preview);
    this.file = null; this.preview = ''; this.uploadedUrl = '';
  }
  async resolve(saved: string, upload: (file: File) => Promise<string>) {
    if (!this.file) return saved;
    if (!this.uploadedUrl) this.uploadedUrl = await upload(this.file);
    return this.uploadedUrl;
  }
}
export function uploadAdminImage(file: File, kind: string, progress: (value: number | null) => void): Promise<string> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/admin/uploads'); xhr.timeout = 60_000;
    xhr.upload.onprogress = event => progress(event.lengthComputable ? Math.round(event.loaded / event.total * 100) : null);
    xhr.onload = () => {
      let body: {url?: string; error?: string} = {};
      try { body = JSON.parse(xhr.responseText); } catch { /* Hosting errors can be plain text. */ }
      if (xhr.status >= 200 && xhr.status < 300 && body.url&&isImageKitUrl(body.url)) resolve(body.url);
      else reject(new Error(body.error || (xhr.status === 503 ? 'ImageKit uploads are not configured. Ask your administrator to configure the upload keys.' : 'The image could not be uploaded. Please retry.')));
    };
    xhr.onerror = () => reject(new Error('The upload connection failed. Check your connection and retry.'));
    xhr.ontimeout = () => reject(new Error('The upload timed out. Please retry.'));
    const body = new FormData(); body.append('file', file); body.append('kind', kind); xhr.send(body);
  });
}

export interface GalleryEntry { id:string; image:string; selection:DeferredImage; error:string; progress:number|null }
export class DeferredGallery {
  rows: GalleryEntry[];
  constructor(images:string[]) { this.rows=images.map((image,index)=>({id:`saved-${index}`,image,selection:new DeferredImage(),error:'',progress:null})); }
  add(){if(this.rows.length<7)this.rows.push({id:crypto.randomUUID(),image:'',selection:new DeferredImage(),error:'',progress:null});}
  remove(id:string){this.rows.find(row=>row.id===id)?.selection.clear();this.rows=this.rows.filter(row=>row.id!==id);}
  change(id:string,image:string){const row=this.rows.find(row=>row.id===id);if(row)row.image=image;}
  move(index:number,direction:number){const next=index+direction;if(next<0||next>=this.rows.length)return;[this.rows[index],this.rows[next]]=[this.rows[next],this.rows[index]];}
  clear(){this.rows.forEach(row=>row.selection.clear());}
}
