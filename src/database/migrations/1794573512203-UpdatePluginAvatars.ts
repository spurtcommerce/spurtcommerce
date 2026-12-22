import { MigrationInterface, QueryRunner } from 'typeorm';

const PLUGIN_AVATARS: Array<{ pluginName: string; pluginAvatar: string; pluginAvatarPath: string }> = [
    { pluginName: 'CashOnDelivery', pluginAvatar: 'Cash on delivery_1792043596863.png', pluginAvatarPath: 'logo/' },
    { pluginName: 'Gmap', pluginAvatar: 'gmap_1792044328625.png', pluginAvatarPath: 'logo/' },
    { pluginName: 'Paypal', pluginAvatar: 'paypal_1792044562975.png', pluginAvatarPath: 'logo/' },
    { pluginName: 'Stripe', pluginAvatar: 'stripe_1792046152357.png', pluginAvatarPath: 'logo/' },
    { pluginName: 'Razorpay', pluginAvatar: 'razorpay_1792045178309.png', pluginAvatarPath: 'logo/' },
    { pluginName: 'Facebook', pluginAvatar: 'facebook_1792044034877.png', pluginAvatarPath: 'logo/' },
    { pluginName: 'Gmail', pluginAvatar: 'gmail_1792044253876.png', pluginAvatarPath: 'logo/' },
    { pluginName: 'ProductAttributes', pluginAvatar: 'product attributes_1792044749821.png', pluginAvatarPath: 'logo/' },
    { pluginName: 'ProductRelated', pluginAvatar: 'Related Product_1792045657992.png', pluginAvatarPath: 'logo/' },
    { pluginName: 'ProductVariants', pluginAvatar: 'Product Variants_1792044954781.png', pluginAvatarPath: 'logo/' },
    { pluginName: 'QuestionAndAnswer', pluginAvatar: 'Question And Answer_1792045034148.png', pluginAvatarPath: 'logo/' },
    { pluginName: 'RatingAndReview', pluginAvatar: 'Rating And Review_1792045107068.png', pluginAvatarPath: 'logo/' },
    { pluginName: 'AbandonedCart', pluginAvatar: 'Abandoned Cart_1792041981810.png', pluginAvatarPath: 'logo/' },
    { pluginName: 'ProductQrCode', pluginAvatar: 'Product QR_1792044823866.png', pluginAvatarPath: 'logo/' },
    { pluginName: 'CommonCatalog', pluginAvatar: 'Common Products_1792043868525.png', pluginAvatarPath: 'logo/' },
    { pluginName: 'Coupon', pluginAvatar: 'Coupon_1792043954961.png', pluginAvatarPath: 'logo/' },
    { pluginName: 'Chat', pluginAvatar: 'Chat_1792043677177.png', pluginAvatarPath: 'logo/' },
    { pluginName: 'ProductPriceGroup', pluginAvatar: 'Personalized Pricing_1792044639814.png', pluginAvatarPath: 'logo/' },
    { pluginName: 'SupplierManagement', pluginAvatar: 'Supplier Management_1792046220769.png', pluginAvatarPath: 'logo/' },
    { pluginName: 'SupportTicket', pluginAvatar: 'Support Ticket_1792046290113.png', pluginAvatarPath: 'logo/' },
    { pluginName: 'Shopify', pluginAvatar: 'Shopify_1792045987920.png', pluginAvatarPath: 'logo/' },
    { pluginName: 'Magento', pluginAvatar: 'Magento_1792044447991.png', pluginAvatarPath: 'logo/' },
    { pluginName: 'WooCommerce', pluginAvatar: 'WooCommerce_1792046420320.png', pluginAvatarPath: 'logo/' },
    { pluginName: 'ShoppingCart', pluginAvatar: 'Shopping Cart_1792046053487.png', pluginAvatarPath: 'logo/' },
    { pluginName: 'RfqAndQuotes', pluginAvatar: 'Rfq And Quotes_1792143077902.png', pluginAvatarPath: 'logo/' },
    { pluginName: 'VendorPaymentTerm', pluginAvatar: 'Vendor Payment Terms_1792142961799.png', pluginAvatarPath: 'logo/' },
    { pluginName: 'Credit', pluginAvatar: 'Credit_1792143014647.png', pluginAvatarPath: 'logo/' },
    { pluginName: 'Theme', pluginAvatar: 'theme_1792142902241.png', pluginAvatarPath: 'logo/' },
    { pluginName: 'AccessAndPermission', pluginAvatar: '', pluginAvatarPath: '' },
    { pluginName: 'CurrencyExchange', pluginAvatar: '', pluginAvatarPath: '' },
    { pluginName: 'Localization', pluginAvatar: '', pluginAvatarPath: '' },
    { pluginName: 'BroadcastNotification', pluginAvatar: 'Broadcast Notification_1792043458326.png', pluginAvatarPath: 'logo/' },
    { pluginName: 'Wallet', pluginAvatar: 'Wallet_1792046348894.png', pluginAvatarPath: 'logo/' },
    { pluginName: 'GiftCard', pluginAvatar: 'GiftCard_1792044154693.png', pluginAvatarPath: 'logo/' },
    { pluginName: 'FAQ', pluginAvatar: '', pluginAvatarPath: '' },
];

export class UpdatePluginAvatars1794573512203 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        const tableExists = await queryRunner.hasTable('plugins');
        if (!tableExists) {
            return;
        }
        for (const item of PLUGIN_AVATARS) {
            await queryRunner.query(
                'UPDATE `plugins` SET `plugin_avatar` = ?, `plugin_avatar_path` = ? WHERE `plugin_name` = ?',
                [item.pluginAvatar, item.pluginAvatarPath, item.pluginName]
            );
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // No-op: previous avatar filenames are not stored
    }
}
