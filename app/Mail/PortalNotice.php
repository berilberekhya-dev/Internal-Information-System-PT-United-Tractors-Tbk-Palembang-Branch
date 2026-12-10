<?php

namespace App\Mail;

use App\Models\NotificationOutbox;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

class PortalNotice extends Mailable
{
    public function __construct(public NotificationOutbox $outbox) {}

    public function envelope(): Envelope
    {
        return new Envelope(from: new Address(config('notification_channels.sender'), 'UT Palembang · Portal Operasional'), subject: '[Prepilot UT Palembang] '.$this->outbox->payload['title']);
    }

    public function content(): Content
    {
        $href = $this->outbox->payload['href'] ?? '/notification-center';
        if (! str_starts_with($href, '/') || str_starts_with($href, '//') || str_contains($href, '/gate')) {
            $href = '/notification-center';
        }

        return new Content(view: 'mail.portal-notice', text: 'mail.portal-notice-text', with: ['notice' => $this->outbox->payload, 'reference' => 'NOTIF-'.$this->outbox->id, 'at' => $this->outbox->created_at->timezone('Asia/Jakarta')->format('d/m/Y H:i').' WIB', 'url' => rtrim(config('notification_channels.portal_url'), '/').$href]);
    }
}
