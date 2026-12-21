import app from 'flarum/admin/app';
import SettingsSection from 'flarum/admin/components/SettingsSection';
import Component, { ComponentAttrs } from 'flarum/common/Component';
import Button from 'flarum/common/components/Button';
import LoadingIndicator from 'flarum/common/components/LoadingIndicator';
import { Children, Vnode, VnodeDOM } from 'mithril';
import type Sortable from 'sortablejs';
import type CustomTabItem from '../../common/models/CustomTabItem';
import MobileTabItemsRegistryAdmin from '../data/MobileTabItemsRegistryAdmin';
import EditCustomTabItemModal from './EditCustomTabItemModal';
import type MobileTabVariant from '../../common/models/MobileTabVariant';
import MobileTabVariantSettings from './MobileTabVariantSettings';
import MobileTabItem from './MobileTabItem';

export default class MobileTabEditor extends Component {
  private status: 'loading' | 'ready' | 'error' = 'loading';
  protected sortableAvailableItems!: Sortable;
  protected sortableVariants?: Sortable;
  /**
   * Sortablejs directly manipulates the DOM, which can confuse Mithril's diffing.
   * Changing this key forces a full re-render of the list, ensuring a clean sync.
   */
  protected forcedRefreshKey = 0;

  oninit(vnode: Vnode<ComponentAttrs, this>) {
    super.oninit(vnode);
    void this.load();
  }

  async load() {
    this.status = 'loading';
    try {
      await Promise.all([app.store.find<MobileTabVariant[]>('mobile-tab-variants'), app.store.find<CustomTabItem[]>('custom-tab-items')]);
      this.status = 'ready';
    } catch {
      this.status = 'error';
    }
    m.redraw();
  }

  view() {
    if (this.status === 'loading') return <LoadingIndicator />;
    if (this.status === 'error') {
      return (
        <Button className="Button" onclick={() => this.load()}>
          {app.translator.trans('acpl-mobile-tab.admin.retry_loading')}
        </Button>
      );
    }

    return (
      <div className="MobileTabEditor">
        {this.variantsContent()}
        {this.availableItemsContent()}
      </div>
    );
  }

  availableItemsContent(): Children {
    return (
      <SettingsSection
        key={`items-${this.forcedRefreshKey}`}
        className="MobileTabAvailableItems"
        label={app.translator.trans('acpl-mobile-tab.admin.available_items')}
        description={app.translator.trans('acpl-mobile-tab.admin.available_items_help')}
      >
        <ul
          className="MobileTabAvailableItems-list MobileTab-items"
          oncreate={this.createAvailableItemsSortable.bind(this)}
          onremove={() => this.sortableAvailableItems?.destroy()}
        >
          {this.availableItems()
            .toArray()
            .map((item) => (
              <li className={`item-${item.itemName}`} key={item.itemName} data-id={item.itemName}>
                <MobileTabItem item={item} />
              </li>
            ))}
        </ul>
        <Button className="Button" icon="fas fa-plus" onclick={() => app.modal.show(EditCustomTabItemModal)}>
          {app.translator.trans('acpl-mobile-tab.admin.create_new_item_button')}
        </Button>
      </SettingsSection>
    );
  }

  variantsContent(): Children {
    return (
      <SettingsSection
        key={`variants-${this.forcedRefreshKey}`}
        className="MobileTabVariants"
        label={app.translator.trans('acpl-mobile-tab.admin.variants.heading')}
        description={app.translator.trans('acpl-mobile-tab.admin.variants.help')}
      >
        <ul className="MobileTabVariants-list" oncreate={this.createVariantsSortable.bind(this)} onremove={() => this.sortableVariants?.destroy()}>
          {[...app.store.all<MobileTabVariant>('mobile-tab-variants')]
            .sort((a, b) => a.position() - b.position())
            .map((variant, index) => (
              <MobileTabVariantSettings key={variant.id()} variant={variant} index={index} onSortEnd={this.refreshLists.bind(this)} />
            ))}
        </ul>

        <Button className="Button MobileTabVariants-add" icon="fas fa-plus" onclick={this.createVariant.bind(this)}>
          {app.translator.trans('acpl-mobile-tab.admin.variants.create')}
        </Button>
      </SettingsSection>
    );
  }

  async createVariant() {
    const variant = app.store.createRecord<MobileTabVariant>('mobile-tab-variants');

    await variant.save({});

    m.redraw();
  }

  availableItems() {
    return new MobileTabItemsRegistryAdmin().items();
  }

  refreshLists() {
    this.forcedRefreshKey++;
    m.redraw();
  }

  async createAvailableItemsSortable(vnode: VnodeDOM) {
    const { default: sortableModule }: { default: typeof Sortable } = await import('flarum/admin/utils/loadSortable');

    this.sortableAvailableItems = sortableModule.create(vnode.dom as HTMLElement, {
      group: {
        name: 'mobile-tab-items',
        pull: 'clone',
        put: ['mobile-tab-items'],
      },
      animation: 150,
      sort: false,
      onEnd: this.refreshLists.bind(this),
    });
  }

  async createVariantsSortable(vnode: VnodeDOM) {
    const { default: sortableModule }: { default: typeof Sortable } = await import('flarum/admin/utils/loadSortable');

    this.sortableVariants = sortableModule.create(vnode.dom as HTMLElement, {
      group: {
        name: 'mobile-tab-variants',
        pull: false,
        put: false,
      },
      animation: 150,
      handle: '.MobileTabVariant-handle',
      draggable: '.MobileTabVariant',
      onEnd: this.refreshLists.bind(this),

      onUpdate: (event) => {
        if (event.oldIndex == null || event.newIndex == null) return;
        if (event.oldIndex === event.newIndex) return;

        const variants = [...app.store.all<MobileTabVariant>('mobile-tab-variants')].sort((a, b) => a.position() - b.position());

        const [moved] = variants.splice(event.oldIndex, 1);
        variants.splice(event.newIndex, 0, moved);

        variants.forEach((variant, position) => {
          variant.pushAttributes({ position });
        });

        void app.request({
          method: 'POST',
          url: `${app.forum.attribute('apiUrl')}/mobile-tab-variants/order`,
          body: {
            order: variants.map((variant) => variant.id()),
          },
        });

        m.redraw();
      },
    });
  }
}
