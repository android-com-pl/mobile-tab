import app from 'flarum/admin/app';
import Button from 'flarum/common/components/Button';
import FormGroup from 'flarum/common/components/FormGroup';
import FormModal, { IFormModalAttrs } from 'flarum/common/components/FormModal';
import Icon from 'flarum/common/components/Icon';
import ItemList from 'flarum/common/utils/ItemList';
import Stream from 'flarum/common/utils/Stream';
import { Children, Vnode } from 'mithril';
import CustomTabItem from '../../common/models/CustomTabItem';

interface EditCustomTabItemModalAttrs extends IFormModalAttrs {
  model?: CustomTabItem;
}

export default class EditCustomTabItemModal extends FormModal<EditCustomTabItemModalAttrs> {
  protected customTabItem!: CustomTabItem;
  protected label!: Stream<string>;
  protected icon!: Stream<string>;
  protected url!: Stream<string>;
  protected isInternal!: Stream<boolean>;
  protected isNewTab!: Stream<boolean>;

  oninit(vnode: Vnode<EditCustomTabItemModalAttrs, this>) {
    super.oninit(vnode);

    this.customTabItem = this.attrs.model || app.store.createRecord('custom-tab-items');

    this.label = Stream(this.customTabItem?.label() || '');
    this.icon = Stream(this.customTabItem?.icon() || '');
    this.url = Stream(this.customTabItem?.url() || '');
    this.isInternal = Stream(this.customTabItem?.isInternal() ?? true);
    this.isNewTab = Stream(this.customTabItem?.isNewTab() || false);
  }

  className() {
    return 'EditCustomTabItemModal';
  }

  title() {
    const label = this.label();
    if (!label.length) return app.translator.trans('acpl-mobile-tab.admin.edit_item.modal_title');

    const iconClass = this.icon();
    if (iconClass.length)
      return (
        <>
          <Icon name={iconClass} /> {label}
        </>
      );

    return label;
  }

  content() {
    return <div className="Modal-body Form">{this.fields().toArray()}</div>;
  }

  fields() {
    const items = new ItemList<Children>();

    items.add(
      'help',
      <p className="helpText">
        {app.translator.trans('acpl-mobile-tab.admin.edit_item.help', {
          a: <a href="https://github.com/android-com-pl/mobile-tab/blob/2.x/README.md#extending" target="_blank" rel="noopener noreferrer" />,
        })}
      </p>,
      100
    );

    items.add(
      'label',
      <FormGroup
        type="text"
        name="label"
        label={app.translator.trans('acpl-mobile-tab.admin.edit_item.label')}
        placeholder={app.translator.trans('acpl-mobile-tab.admin.edit_item.label_placeholder')}
        stream={this.label}
        required
      />
    );

    items.add(
      'icon',
      <FormGroup
        type="icon"
        name="icon"
        label={app.translator.trans('acpl-mobile-tab.admin.edit_item.icon')}
        placeholder="fas fa-home"
        stream={this.icon}
        required
      />
    );

    items.add(
      'linkType',
      <FormGroup
        type="select"
        label={app.translator.trans('acpl-mobile-tab.admin.edit_item.type.heading')}
        help={app.translator.trans(`acpl-mobile-tab.admin.edit_item.type.${this.isInternal() ? 'internal' : 'external'}.help`)}
        options={{
          internal: app.translator.trans('acpl-mobile-tab.admin.edit_item.type.internal.label'),
          external: app.translator.trans('acpl-mobile-tab.admin.edit_item.type.external.label'),
        }}
        default="internal"
        value={this.isInternal() ? 'internal' : 'external'}
        onchange={(value: string) => this.isInternal(value === 'internal')}
      />
    );

    items.add(
      'url',
      <FormGroup
        type={this.isInternal() ? 'text' : 'url'}
        name="url"
        label={app.translator.trans(`acpl-mobile-tab.admin.edit_item.${this.isInternal() ? 'path' : 'url'}`)}
        help={app.translator.trans(`acpl-mobile-tab.admin.edit_item.url_help.${this.isInternal() ? 'internal' : 'external'}`, {
          baseUrl: <code>{app.forum.attribute('baseUrl')}</code>,
        })}
        placeholder={this.isInternal() ? '/example-path' : 'https://example.com'}
        stream={this.url}
        required
      />
    );

    if (!this.isInternal()) {
      items.add(
        'openNewTab',
        <FormGroup type="boolean" label={app.translator.trans('acpl-mobile-tab.admin.edit_item.open_new_tab_checkbox')} stream={this.isNewTab} />
      );
    }

    items.add(
      'actions',
      <div className="Form-group Form-controls">
        <Button type="submit" className="Button Button--primary" disabled={this.loading} loading={this.loading}>
          {app.translator.trans('acpl-mobile-tab.admin.edit_item.submit_button')}
        </Button>
        {this.customTabItem.exists && (
          <Button className="Button Button--danger EditCustomTabItemModal-delete" disabled={this.loading} onclick={this.delete.bind(this)}>
            {app.translator.trans('acpl-mobile-tab.admin.edit_item.delete_button')}
          </Button>
        )}
      </div>
    );

    return items;
  }

  submitData() {
    return {
      label: this.label(),
      url: this.url(),
      icon: this.icon(),
      isInternal: this.isInternal(),
      isNewTab: !this.isInternal() && this.isNewTab(),
    };
  }

  onsubmit(e: SubmitEvent) {
    e.preventDefault();
    this.loading = true;

    this.customTabItem.save(this.submitData(), { errorHandler: this.onerror.bind(this) }).then(
      () => this.hide(),
      () => this.loaded()
    );
  }

  async delete() {
    const confirmed = await app.confirm({
      message: app.translator.trans('acpl-mobile-tab.admin.edit_item.delete_item_confirmation'),
      confirmText: app.translator.trans('acpl-mobile-tab.admin.edit_item.delete_button'),
      danger: true,
    });

    if (!confirmed) return;

    this.loading = true;
    await this.customTabItem.delete().then(
      () => this.hide(),
      () => this.loaded()
    );
  }
}
