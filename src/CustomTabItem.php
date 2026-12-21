<?php

namespace Acpl\MobileTab;

use Flarum\Database\AbstractModel;
use Illuminate\Database\Eloquent\Attributes\Table;

/**
 * @property int $id
 * @property string $url
 * @property string $label
 * @property string $icon
 * @property bool $is_internal
 * @property bool $is_new_tab
 */
#[Table('custom_mobile_tab_items')]
class CustomTabItem extends AbstractModel
{
    protected function casts(): array
    {
        return [
            'is_new_tab' => 'boolean',
            'is_internal' => 'boolean',
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }
}
